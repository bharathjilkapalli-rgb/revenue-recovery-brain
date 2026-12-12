import { beforeEach, describe, it } from 'node:test';
import { expect } from 'expect';
import { NextRequest } from 'next/server';
import { freshDatabase, insertUserWithRole } from '../helpers/db';
import { POST as register } from '@/app/api/auth/register/route';
import { POST as approve } from '@/app/api/recovery/[id]/approve/route';
import { POST as policy } from '@/app/api/policy/route';
import { POST as simulateEvent } from '@/app/api/test/simulate-event/route';
import { GET as recoveryList } from '@/app/api/recovery/route';
import { GET as metrics } from '@/app/api/metrics/route';
import { createSession } from '@/lib/auth/session';
import { SESSION_COOKIE } from '@/lib/auth/token';
import { getStore } from '@/lib/db/store';

function jsonPost(path: string, body: unknown, cookie?: string): NextRequest {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (cookie) headers.cookie = cookie;
  return new NextRequest(`http://localhost${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
}

function getRequest(path: string, cookie?: string): NextRequest {
  const headers: Record<string, string> = {};
  if (cookie) headers.cookie = cookie;
  return new NextRequest(`http://localhost${path}`, { headers });
}

interface Registered {
  cookie: string;
  organizationId: string;
  userId: string;
}

async function registerOwner(email: string, organizationName: string): Promise<Registered> {
  const res = await register(
    jsonPost('/api/auth/register', {
      name: 'Owner',
      email,
      password: 'Password123',
      organizationName,
    })
  );
  expect(res.status).toBe(200);
  const body = await res.json();
  const value = res.cookies.get(SESSION_COOKIE)?.value;
  expect(value).toBeTruthy();
  return {
    cookie: `${SESSION_COOKIE}=${value}`,
    organizationId: body.organizationId,
    userId: body.userId ?? '',
  };
}

async function cookieForRole(userId: string, organizationId: string): Promise<string> {
  const session = await createSession(userId, organizationId);
  return `${SESSION_COOKIE}=${session.token}`;
}

describe('multi-tenancy at the API boundary', () => {
  beforeEach(() => {
    freshDatabase();
    process.env.SEED_DEMO_DATA = 'true';
  });

  it('each workspace only ever lists its own cases', async () => {
    const orgA = await registerOwner('a@example.com', 'Org A');
    const orgB = await registerOwner('b@example.com', 'Org B');

    const bodyA = await (
      await recoveryList(getRequest('/api/recovery?env=TEST', orgA.cookie))
    ).json();
    const bodyB = await (
      await recoveryList(getRequest('/api/recovery?env=TEST', orgB.cookie))
    ).json();

    expect(bodyA.count).toBe(6);
    expect(bodyB.count).toBe(6);
    // Deterministic seed ids exist in BOTH orgs — same ids, distinct rows.
    expect(bodyA.cases[0].id).toBe(bodyB.cases[0].id);
  });

  it('org B cannot approve a case that only exists in org A (404, not 403)', async () => {
    const orgA = await registerOwner('a@example.com', 'Org A');
    const orgB = await registerOwner('b@example.com', 'Org B');

    // A unique case that only org A has.
    const simRes = await simulateEvent(
      jsonPost('/api/test/simulate-event', { customerName: 'Unique Person' }, orgA.cookie)
    );
    expect(simRes.status).toBe(200);
    const uniqueCaseId = (await simRes.json()).case.id as string;

    const denied = await approve(
      jsonPost(`/api/recovery/${uniqueCaseId}/approve`, {}, orgB.cookie),
      { params: Promise.resolve({ id: uniqueCaseId }) }
    );
    expect(denied.status).toBe(404);

    const allowed = await approve(
      jsonPost(`/api/recovery/${uniqueCaseId}/approve`, {}, orgA.cookie),
      { params: Promise.resolve({ id: uniqueCaseId }) }
    );
    expect(allowed.status).toBe(200);

    // The write landed in A's store only — B's copy of that id is untouched.
    expect((await getStore(orgA.organizationId, 'TEST').getCaseById(uniqueCaseId))?.status).toBe(
      'RECOVERY_READY'
    );
    expect(await getStore(orgB.organizationId, 'TEST').getCaseById(uniqueCaseId)).toBeNull();
  });

  it('unauthenticated API calls get 401', async () => {
    await registerOwner('a@example.com', 'Org A');
    const res = await recoveryList(getRequest('/api/recovery'));
    expect(res.status).toBe(401);
  });
});

describe('role guards', () => {
  beforeEach(() => {
    freshDatabase();
    process.env.SEED_DEMO_DATA = 'true';
  });

  async function setupWithRole(role: 'viewer' | 'analyst'): Promise<{
    cookie: string;
    organizationId: string;
  }> {
    const owner = await registerOwner('owner@example.com', 'Role Org');
    const userId = `usr_${role}_test`;
    await insertUserWithRole({
      userId,
      email: `${role}@example.com`,
      organizationId: owner.organizationId,
      role,
    });
    return { cookie: await cookieForRole(userId, owner.organizationId), organizationId: owner.organizationId };
  }

  it('viewers can read metrics but cannot change policy', async () => {
    const { cookie } = await setupWithRole('viewer');

    const read = await metrics(getRequest('/api/metrics?env=TEST', cookie));
    expect(read.status).toBe(200);

    const write = await policy(
      jsonPost('/api/policy?env=TEST', { maximumRetryAttempts: 1 }, cookie)
    );
    expect(write.status).toBe(403);
    expect((await write.json()).error).toMatch(/owners and admins/);
  });

  it('viewers cannot approve high-value cases', async () => {
    const { cookie } = await setupWithRole('viewer');
    const res = await approve(
      jsonPost('/api/recovery/case_pay_test_9820/approve', {}, cookie),
      { params: Promise.resolve({ id: 'case_pay_test_9820' }) }
    );
    expect(res.status).toBe(403);
  });

  it('analysts can generate test events but cannot change policy', async () => {
    const { cookie, organizationId } = await setupWithRole('analyst');

    const sim = await simulateEvent(
      jsonPost('/api/test/simulate-event', { customerName: 'Analyst Case' }, cookie)
    );
    expect(sim.status).toBe(200);
    expect((await getStore(organizationId, 'TEST').getCases()).length).toBeGreaterThan(6);

    const write = await policy(
      jsonPost('/api/policy?env=TEST', { maximumRetryAttempts: 1 }, cookie)
    );
    expect(write.status).toBe(403);
  });

  it('admins and owners may change policy', async () => {
    const owner = await registerOwner('owner@example.com', 'Role Org');
    const res = await policy(
      jsonPost('/api/policy?env=TEST', { maximumRetryAttempts: 4 }, owner.cookie)
    );
    expect(res.status).toBe(200);
    expect((await res.json()).policy.maximumRetryAttempts).toBe(4);
  });
});
