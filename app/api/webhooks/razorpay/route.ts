import { NextRequest, NextResponse } from 'next/server';
import { extractEventDetails } from '@/lib/razorpay/webhooks';
import { RazorpayWebhookPayload } from '@/lib/razorpay/types';
import { getStore } from '@/lib/db/store';
import { resolveWebhookTarget } from '@/lib/db/webhookTarget';
import { createAuditLog } from '@/lib/db/audit';
import { orchestrateRecoveryCase } from '@/lib/agents/orchestrator';
import { enforceRateLimit } from '@/lib/api/rateLimit';
import type { AppEnvironment, FailureReason, Payment, PaymentMethod } from '@/types';

type IngestResult =
  | { duplicate: true }
  | {
      duplicate: false;
      action: string;
      caseId?: string;
      status?: string;
      recoveredAmount?: number;
      message?: string;
    };

/**
 * Razorpay webhook ingestion.
 *
 * Security properties:
 *  - HMAC-SHA256 signature verified against the owning organisation's secret
 *  - idempotency enforced by a UNIQUE index inside one transaction, so
 *    concurrent redeliveries cannot create duplicate cases
 *  - no cookie auth (Razorpay has no session) — the signature *is* the auth
 */
export async function POST(req: NextRequest) {
  try {
    const limited = enforceRateLimit(req, 'webhook', 300, 60_000);
    if (limited) return limited;

    const rawBody = await req.text();
    const signature = req.headers.get('x-razorpay-signature') || '';

    const target = await resolveWebhookTarget(rawBody, signature);
    if (!target) {
      return NextResponse.json(
        {
          error: 'No webhook endpoint is configured for this signature.',
          hint: 'Set RAZORPAY_WEBHOOK_SECRET, or store a webhook secret on the organisation.',
        },
        { status: 401 }
      );
    }

    const payload: RazorpayWebhookPayload = JSON.parse(rawBody);
    const details = extractEventDetails(payload);

    const environment: AppEnvironment =
      (process.env.RAZORPAY_MODE || 'TEST').toUpperCase() === 'LIVE' ? 'LIVE' : 'TEST';

    const store = getStore(target.organization.id, environment);

    const result: IngestResult = await store.runInTransaction(async (txn) => {
      const claimed = await txn.recordWebhookEvent({
        id: `wh_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`,
        externalEventId: details.eventId,
        eventType: details.eventType,
        payload,
        signatureValid: Boolean(signature),
        processingStatus: 'PROCESSED',
        receivedAt: new Date().toISOString(),
        processedAt: new Date().toISOString(),
      });

      if (!claimed) {
        return { duplicate: true as const };
      }

      await txn.touchWebhookReceived();
      await txn.addAuditLog(
        createAuditLog(
          'WEBHOOK_RECEIVED',
          'WEBHOOK',
          details.eventId,
          `Received event ${details.eventType} for payment ${details.paymentId || details.paymentLinkId || 'N/A'}`
        )
      );

      if (details.eventType === 'payment.failed') {
        return ingestPaymentFailed(txn, details);
      }

      if (
        details.eventType === 'payment.captured' ||
        details.eventType === 'payment_link.paid' ||
        details.eventType === 'order.paid'
      ) {
        return ingestPaymentSettled(txn, details);
      }

      return {
        duplicate: false as const,
        action: 'RECORDED',
        message: `Event ${details.eventType} recorded successfully.`,
      };
    });

    if (result.duplicate) {
      return NextResponse.json({
        status: 'ALREADY_PROCESSED',
        eventId: details.eventId,
        message: 'Duplicate event received and skipped safely.',
      });
    }

    return NextResponse.json({ success: true, ...result });
  } catch (err) {
    console.error('Webhook processing error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Internal Server Error' },
      { status: 500 }
    );
  }
}

type Txn = ReturnType<typeof getStore>;

async function ingestPaymentFailed(
  txn: Txn,
  details: ReturnType<typeof extractEventDetails>
): Promise<IngestResult> {
  const paymentAmount = details.amountRupees || 4999;
  const paymentMethod = (details.method || 'UPI') as PaymentMethod;
  const failureReason = (details.failureReason || 'Temporary Bank Failure') as FailureReason;

  const customerId = `cust_${(details.customerEmail || 'customer').replace(/[^a-zA-Z0-9]/g, '')}`;
  let customer = (await txn.getCustomers()).find((c) => c.externalCustomerId === customerId);

  if (!customer) {
    customer = {
      id: customerId,
      externalCustomerId: customerId,
      name: details.customerName || 'Subscriber',
      email: details.customerEmail || 'subscriber@example.com',
      phone: details.customerPhone || '+91 9800000000',
      lifetimeValue: paymentAmount * 6,
      subscriptionAgeMonths: 6,
      preferredPaymentMethod: paymentMethod,
      preferredPaymentWindow: '19:00-22:00',
      churnScore: 0.18,
      customerSegment: paymentAmount > 20000 ? 'High-Value Customer' : 'Loyal Customer',
      successRate: 0.92,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await txn.saveCustomer(customer);
  }

  const payment: Payment = {
    id: details.paymentId || `pay_${Date.now()}`,
    externalPaymentId: details.paymentId || `pay_${Date.now()}`,
    externalOrderId: details.orderId,
    customerId: customer.id,
    customerName: customer.name,
    amount: paymentAmount,
    currency: 'INR',
    status: 'failed',
    method: paymentMethod,
    failureReason,
    failureCode: `ERR_${failureReason.toUpperCase().replace(/\s+/g, '_')}`,
    retryCount: 1,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  await txn.savePayment(payment);

  const recoveryCase = orchestrateRecoveryCase(payment, customer, await txn.getPolicy());
  await txn.saveCase(recoveryCase);

  await txn.addAuditLog(
    createAuditLog(
      'RECOVERY_CASE_CREATED',
      'RECOVERY_CASE',
      recoveryCase.id,
      `Case created for ${customer.name} (₹${payment.amount}). Diagnosed: ${recoveryCase.diagnosis.rootCause}. Strategy: ${recoveryCase.strategy.recommendedAction}`
    )
  );

  return {
    duplicate: false,
    action: 'CASE_CREATED',
    caseId: recoveryCase.id,
    status: recoveryCase.status,
  };
}

async function ingestPaymentSettled(
  txn: Txn,
  details: ReturnType<typeof extractEventDetails>
): Promise<IngestResult> {
  const matchPaymentId = details.paymentId;
  const matchLinkId = details.paymentLinkId;

  const targetCase = (await txn.getCases()).find(
    (c) =>
      (matchPaymentId &&
        (c.paymentId === matchPaymentId || c.payment.externalPaymentId === matchPaymentId)) ||
      (matchLinkId && c.execution?.paymentLinkId === matchLinkId) ||
      (matchLinkId && c.execution?.paymentLinkUrl?.includes(matchLinkId))
  );

  if (!targetCase) {
    return {
      duplicate: false,
      action: 'RECORDED',
      message: 'Settlement event recorded; no matching recovery case found.',
    };
  }

  const recoveredAmount = details.amountRupees || targetCase.payment.amount;
  targetCase.status = 'RECOVERED';
  targetCase.actualRecoveredAmount = recoveredAmount;
  targetCase.updatedAt = new Date().toISOString();

  await txn.saveCase(targetCase);

  await txn.recordStrategyOutcome({
    id: `out_${Date.now()}`,
    recoveryCaseId: targetCase.id,
    strategy: targetCase.strategy.recommendedAction,
    customerSegment: targetCase.customer.customerSegment,
    failureType: targetCase.payment.failureReason,
    result: 'SUCCESS',
    recoveredAmount,
    recoveryTimeSeconds: 120,
    createdAt: new Date().toISOString(),
  });

  await txn.addAuditLog(
    createAuditLog(
      'RECOVERY_SETTLED',
      'RECOVERY_CASE',
      targetCase.id,
      `Payment of ₹${recoveredAmount} confirmed by Razorpay webhook (${details.eventType}). Case closed as RECOVERED.`
    )
  );

  return {
    duplicate: false,
    action: 'CASE_SETTLED',
    caseId: targetCase.id,
    recoveredAmount,
  };
}
