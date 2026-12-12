import { createHmac } from 'node:crypto';
import { beforeEach, describe, it } from 'node:test';
import { expect } from 'expect';
import { eq } from 'drizzle-orm';
import { NextRequest } from 'next/server';
import { db, freshDatabase } from '../helpers/db';
import { POST as webhook } from '@/app/api/webhooks/razorpay/route';
import { POST as register } from '@/app/api/auth/register/route';
import { getStore } from '@/lib/db/store';
import * as schema from '@/lib/db/schema';

const SECRET = 'whsec_test_secret_value_1234567890';

function sign(rawBody: string, secret: string): string {
  return createHmac('sha256', secret).update(rawBody).digest('hex');
}

function webhookRequest(rawBody: string, signature?: string): NextRequest {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (signature) headers['x-razorpay-signature'] = signature;
  return new NextRequest('http://localhost/api/webhooks/razorpay', {
    method: 'POST',
    headers,
    body: rawBody,
  });
}

function failedPayload(paymentId = 'pay_wh_test_1'): string {
  return JSON.stringify({
    event: 'payment.failed',
    created_at: 1765000000,
    payload: {
      payment: {
        entity: {
          id: paymentId,
          amount: 499900,
          currency: 'INR',
          status: 'failed',
          method: 'upi',
          email: 'wh.customer@example.com',
          contact: '+919876543210',
          error_description: 'Insufficient Funds',
          order_id: 'order_wh_1',
        },
      },
    },
  });
}

function capturedPayload(paymentId: string): string {
  return JSON.stringify({
    event: 'payment.captured',
    created_at: 1765000100,
    payload: {
      payment: {
        entity: {
          id: paymentId,
          amount: 499900,
          currency: 'INR',
          status: 'captured',
          method: 'upi',
          email: 'wh.customer@example.com',
          contact: '+919876543210',
        },
      },
    },
  });
}

async function registerSingleOrg(): Promise<string> {
  const res = await register(
    new NextRequest('http://localhost/api/auth/register', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        name: 'Webhook Owner',
        email: 'wh@example.com',
        password: 'Password123',
        organizationName: 'Webhook Org',
      }),
    })
  );
  expect(res.status).toBe(200);
  const body = await res.json();
  return body.organizationId as string;
}

describe('Razorpay webhook ingestion', () => {
  beforeEach(() => {
    freshDatabase();
    delete process.env.RAZORPAY_WEBHOOK_SECRET;
    delete process.env.DEFAULT_ORGANIZATION_ID;
    process.env.ALLOW_INSECURE_WEBHOOKS = 'false';
    process.env.RAZORPAY_MODE = 'TEST';
  });

  it('rejects an unsigned webhook when no secret is configured', async () => {
    const res = await webhook(webhookRequest(failedPayload()));
    expect(res.status).toBe(401);
  });

  it('rejects a webhook signed with the wrong secret', async () => {
    process.env.RAZORPAY_WEBHOOK_SECRET = SECRET;
    await registerSingleOrg();

    const raw = failedPayload();
    const res = await webhook(webhookRequest(raw, sign(raw, 'wrong-secret')));
    expect(res.status).toBe(401);
  });

  it('processes a correctly signed webhook exactly once (idempotent)', async () => {
    process.env.RAZORPAY_WEBHOOK_SECRET = SECRET;
    const organizationId = await registerSingleOrg();
    const store = getStore(organizationId, 'TEST');

    const raw = failedPayload();

    const first = await webhook(webhookRequest(raw, sign(raw, SECRET)));
    expect(first.status).toBe(200);
    const firstBody = await first.json();
    expect(firstBody.action).toBe('CASE_CREATED');
    expect(firstBody.caseId).toBeTruthy();
    expect((await store.getCases()).length).toBe(1);

    // Razorpay redelivers the same event — must not create a second case.
    const second = await webhook(webhookRequest(raw, sign(raw, SECRET)));
    expect(second.status).toBe(200);
    expect((await second.json()).status).toBe('ALREADY_PROCESSED');
    expect((await store.getCases()).length).toBe(1);

    // ...and the webhook table recorded both deliveries.
    const events = await (await db()).select().from(schema.webhookEvents).all();
    expect(events.length).toBe(1);
  });

  it('settles the matching case when payment.captured arrives', async () => {
    process.env.RAZORPAY_WEBHOOK_SECRET = SECRET;
    const organizationId = await registerSingleOrg();
    const store = getStore(organizationId, 'TEST');

    const failed = failedPayload('pay_wh_settle_1');
    await webhook(webhookRequest(failed, sign(failed, SECRET)));
    expect((await store.getCases()).length).toBe(1);

    const captured = capturedPayload('pay_wh_settle_1');
    const res = await webhook(webhookRequest(captured, sign(captured, SECRET)));
    expect(res.status).toBe(200);
    expect((await res.json()).action).toBe('CASE_SETTLED');

    const settled = (await store.getCases())[0];
    expect(settled.status).toBe('RECOVERED');
    expect(settled.actualRecoveredAmount).toBe(4999);

    // Learning loop received the outcome.
    expect((await store.getStrategyPerformance()).some((s) => s.totalCases >= 1)).toBe(true);
  });

  it('routes webhooks to the organisation that owns the signing secret', async () => {
    const orgA = await registerSingleOrg();
    const resB = await register(
      new NextRequest('http://localhost/api/auth/register', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          name: 'B Owner',
          email: 'b@example.com',
          password: 'Password123',
          organizationName: 'Org B',
        }),
      })
    );
    expect(resB.status).toBe(200);
    const orgB = (await resB.json()).organizationId as string;

    // Only org B has a stored webhook secret.
    await (await db())
      .update(schema.organizations)
      .set({ razorpayWebhookSecret: 'whsec_owned_by_b' })
      .where(eq(schema.organizations.id, orgB))
      .run();

    const raw = failedPayload('pay_wh_routed_1');
    const res = await webhook(webhookRequest(raw, sign(raw, 'whsec_owned_by_b')));
    expect(res.status).toBe(200);
    expect((await res.json()).action).toBe('CASE_CREATED');

    expect((await getStore(orgB, 'TEST').getCases()).length).toBe(1);
    expect((await getStore(orgA, 'TEST').getCases()).length).toBe(0);
  });

  it('honours the unsigned dev bypass in TEST only', async () => {
    delete process.env.RAZORPAY_WEBHOOK_SECRET;
    process.env.ALLOW_INSECURE_WEBHOOKS = 'true';
    const organizationId = await registerSingleOrg();

    const testRes = await webhook(webhookRequest(failedPayload('pay_wh_insecure_1')));
    expect(testRes.status).toBe(200);
    expect((await getStore(organizationId, 'TEST').getCases()).length).toBe(1);

    process.env.RAZORPAY_MODE = 'LIVE';
    try {
      const liveRes = await webhook(webhookRequest(failedPayload('pay_wh_insecure_2')));
      expect(liveRes.status).toBe(401);
      expect((await getStore(organizationId, 'LIVE').getCases()).length).toBe(0);
    } finally {
      process.env.RAZORPAY_MODE = 'TEST';
    }
  });
});
