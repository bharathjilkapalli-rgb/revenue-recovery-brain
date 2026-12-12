import { beforeEach, describe, it } from 'node:test';
import { expect } from 'expect';
import { freshDatabase } from '../helpers/db';
import { getStore } from '@/lib/db/store';
import { generateTestModeCases } from '@/lib/test/demoData';
import type { RecoveryCase } from '@/types';

async function seedCases(organizationId: string, cases: RecoveryCase[]): Promise<void> {
  const store = getStore(organizationId, 'TEST');
  for (const c of cases) {
    await store.saveCustomer(c.customer);
    await store.savePayment(c.payment);
    await store.saveCase(c);
  }
}

const sum = (list: RecoveryCase[], pick: (c: RecoveryCase) => number) =>
  list.reduce((total, c) => total + pick(c), 0);

describe('RecoveryStore tenancy & environment scoping', () => {
  beforeEach(() => freshDatabase());

  it('never leaks cases across organisations', async () => {
    const cases = generateTestModeCases();
    await seedCases('org_alpha', cases);

    const alpha = getStore('org_alpha', 'TEST');
    const beta = getStore('org_beta', 'TEST');

    expect((await alpha.getCases()).length).toBe(cases.length);
    expect(await beta.getCases()).toEqual([]);
    expect(await beta.getCaseById(cases[0].id)).toBeNull();
    expect(await alpha.getCaseById(cases[0].id)).not.toBeNull();
  });

  it('never leaks cases across environments', async () => {
    const cases = generateTestModeCases();
    await seedCases('org_alpha', cases);

    expect((await getStore('org_alpha', 'TEST').getCases()).length).toBe(cases.length);
    expect(await getStore('org_alpha', 'LIVE').getCases()).toEqual([]);
  });

  it('supports the same deterministic case id in two organisations', async () => {
    const [first] = generateTestModeCases();
    await seedCases('org_alpha', [first]);
    await seedCases('org_beta', [first]);

    expect(await getStore('org_alpha', 'TEST').getCaseById(first.id)).not.toBeNull();
    expect(await getStore('org_beta', 'TEST').getCaseById(first.id)).not.toBeNull();
  });

  it('scopes metrics to the organisation and environment', async () => {
    const cases = generateTestModeCases();
    await seedCases('org_alpha', cases);
    await seedCases('org_beta', cases.slice(0, 2));

    const alphaMetrics = await getStore('org_alpha', 'TEST').getMetrics();
    const betaMetrics = await getStore('org_beta', 'TEST').getMetrics();

    expect(alphaMetrics.investigatedCount).toBe(cases.length);
    expect(betaMetrics.investigatedCount).toBe(2);
    expect(alphaMetrics.revenueAtRisk).toBeGreaterThan(betaMetrics.revenueAtRisk);
    expect((await getStore('org_alpha', 'LIVE').getMetrics()).investigatedCount).toBe(0);
  });

  it('aggregates metrics in SQL and updates after settlement', async () => {
    const cases = generateTestModeCases();
    await seedCases('org_alpha', cases);
    const store = getStore('org_alpha', 'TEST');

    const active = cases.filter(
      (c) => c.status !== 'RECOVERED' && c.status !== 'NON_RECOVERABLE'
    );
    const before = await store.getMetrics();
    expect(before.revenueAtRisk).toBe(sum(active, (c) => c.payment.amount));
    expect(before.predictedRecoverable).toBe(
      sum(active, (c) => c.prediction.expectedRecoveryValue)
    );
    expect(before.recoveredRevenue).toBe(0);
    expect(before.activeCaseCount).toBe(active.length);

    const target = active[0];
    target.status = 'RECOVERED';
    target.actualRecoveredAmount = target.payment.amount;
    await store.saveCase(target);

    const after = await store.getMetrics();
    expect(after.recoveredRevenue).toBe(target.payment.amount);
    expect(after.revenueAtRisk).toBe(before.revenueAtRisk - target.payment.amount);
    expect(after.recoveryRate).toBe(
      Math.round((after.recoveredRevenue / (after.revenueAtRisk + after.recoveredRevenue)) * 100)
    );
  });

  it('deduplicates webhook events by external event id', async () => {
    const store = getStore('org_alpha', 'TEST');
    const event = {
      id: 'wh_1',
      externalEventId: 'evt_pay_1_payment.failed',
      eventType: 'payment.failed',
      payload: { event: 'payment.failed' },
      signatureValid: true,
      processingStatus: 'PROCESSED' as const,
      receivedAt: new Date().toISOString(),
      processedAt: new Date().toISOString(),
    };

    expect(await store.recordWebhookEvent(event)).toBe(true);
    expect(await store.recordWebhookEvent({ ...event, id: 'wh_2' })).toBe(false);
  });

  it('rolls back all writes when a transaction throws', async () => {
    const [first] = generateTestModeCases();
    const store = getStore('org_alpha', 'TEST');

    await expect(
      store.runInTransaction(async (txn) => {
        await txn.saveCustomer(first.customer);
        await txn.savePayment(first.payment);
        await txn.saveCase(first);
        throw new Error('boom');
      })
    ).rejects.toThrow('boom');

    expect(await store.getCaseById(first.id)).toBeNull();
    expect(await store.getPayments()).toEqual([]);
  });

  it('commits writes when the transaction succeeds', async () => {
    const [first] = generateTestModeCases();
    const store = getStore('org_alpha', 'TEST');

    await store.runInTransaction(async (txn) => {
      await txn.saveCustomer(first.customer);
      await txn.savePayment(first.payment);
      await txn.saveCase(first);
    });

    expect(await store.getCaseById(first.id)).not.toBeNull();
  });

  it('merges policy patches without dropping other fields', async () => {
    const store = getStore('org_alpha', 'TEST');
    const original = await store.getPolicy();

    const updated = await store.updatePolicy({ maximumRetryAttempts: 7 });

    expect(updated.maximumRetryAttempts).toBe(7);
    expect(updated.highValueApprovalThreshold).toBe(original.highValueApprovalThreshold);
    expect((await store.getPolicy()).maximumRetryAttempts).toBe(7);
  });

  it('records strategy outcomes for the learning loop', async () => {
    const [first] = generateTestModeCases();
    await seedCases('org_alpha', [first]);
    const store = getStore('org_alpha', 'TEST');

    await store.recordStrategyOutcome({
      id: 'out_test_1',
      recoveryCaseId: first.id,
      strategy: 'SEND_PAYMENT_LINK',
      customerSegment: 'Loyal Customer',
      failureType: 'Insufficient Funds',
      result: 'SUCCESS',
      recoveredAmount: first.payment.amount,
      recoveryTimeSeconds: 120,
      createdAt: new Date().toISOString(),
    });

    const stats = await store.getStrategyPerformance();
    expect(stats.some((s) => s.totalCases >= 1)).toBe(true);
  });
});
