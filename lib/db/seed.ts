import type { AppDatabase, DbHandle } from './client';
import * as schema from './schema';
import {
  INITIAL_TEST_CUSTOMERS,
  INITIAL_TEST_PAYMENTS,
  INITIAL_TEST_POLICY,
  generateTestModeCases,
} from '@/lib/test/demoData';
import { hashPassword } from '@/lib/auth/password';

export interface SeedResult {
  seeded: boolean;
  organizationId: string;
  demoUserEmail: string;
  demoUserPassword: string;
}

export function isSeedingEnabled(): boolean {
  return process.env.SEED_DEMO_DATA !== 'false';
}

/**
 * Loads the deterministic TEST-mode sandbox dataset into a workspace.
 *
 * LIVE is always left empty — no fabricated rows can ever appear there.
 * Shared by the first-boot seed and by workspace registration so a brand new
 * account is immediately explorable instead of showing an empty dashboard.
 */
export async function seedTestDataset(db: DbHandle, organizationId: string): Promise<void> {
  const now = new Date().toISOString();
  const cases = generateTestModeCases();

  await db
    .insert(schema.customers)
    .values(
      INITIAL_TEST_CUSTOMERS.map((c) => ({
        id: c.id,
        organizationId,
        environment: 'TEST' as const,
        externalCustomerId: c.externalCustomerId,
        name: c.name,
        email: c.email,
        phone: c.phone,
        lifetimeValue: c.lifetimeValue,
        subscriptionAgeMonths: c.subscriptionAgeMonths,
        preferredPaymentMethod: c.preferredPaymentMethod,
        preferredPaymentWindow: c.preferredPaymentWindow,
        churnScore: c.churnScore,
        customerSegment: c.customerSegment,
        successRate: c.successRate,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
      }))
    )
    .onConflictDoNothing()
    .run();

  await db
    .insert(schema.payments)
    .values(
      INITIAL_TEST_PAYMENTS.map((p) => ({
        id: p.id,
        organizationId,
        environment: 'TEST' as const,
        externalPaymentId: p.externalPaymentId,
        externalOrderId: p.externalOrderId ?? null,
        customerId: p.customerId,
        customerName: p.customerName,
        amount: p.amount,
        currency: p.currency,
        status: p.status,
        method: p.method,
        failureReason: p.failureReason,
        failureCode: p.failureCode ?? null,
        retryCount: p.retryCount,
        subscriptionId: p.subscriptionId ?? null,
        planName: p.planName ?? null,
        createdAt: p.createdAt,
        updatedAt: p.updatedAt,
      }))
    )
    .onConflictDoNothing()
    .run();

  await db
    .insert(schema.recoveryCases)
    .values(
      cases.map((c) => ({
        id: c.id,
        organizationId,
        environment: 'TEST' as const,
        paymentId: c.payment.id,
        customerId: c.customer.id,
        status: c.status,
        diagnosis: c.diagnosis,
        prediction: c.prediction,
        customerContext: c.customerContext,
        strategy: c.strategy,
        guardrail: c.guardrail,
        execution: c.execution ?? null,
        recoveryProbability: c.prediction.recoveryProbability,
        expectedRecoveryValue: c.prediction.expectedRecoveryValue,
        actualRecoveredAmount: c.actualRecoveredAmount ?? null,
        isDemoCase: true,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
      }))
    )
    .onConflictDoNothing()
    .run();

  await db
    .insert(schema.strategyOutcomes)
    .values([
      {
        id: 'out_test_1',
        organizationId,
        environment: 'TEST' as const,
        recoveryCaseId: 'case_test_hist_1',
        strategy: 'SEND_PAYMENT_LINK',
        customerSegment: 'Loyal Customer',
        failureType: 'Insufficient Funds',
        result: 'SUCCESS' as const,
        recoveredAmount: 4999,
        recoveryTimeSeconds: 134,
        createdAt: new Date(Date.now() - 86400000).toISOString(),
      },
      {
        id: 'out_test_2',
        organizationId,
        environment: 'TEST' as const,
        recoveryCaseId: 'case_test_hist_2',
        strategy: 'SUGGEST_ALTERNATE_PAYMENT_METHOD',
        customerSegment: 'High-Value Customer',
        failureType: 'Card Expired',
        result: 'SUCCESS' as const,
        recoveredAmount: 12999,
        recoveryTimeSeconds: 240,
        createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
      },
    ])
    .onConflictDoNothing()
    .run();

  await db
    .insert(schema.auditLogs)
    .values([
      {
        id: `aud_seed_${organizationId}_1`,
        organizationId,
        environment: 'TEST' as const,
        actorType: 'SYSTEM',
        actorId: 'SYSTEM',
        action: 'SYSTEM_INITIALIZED',
        resourceType: 'POLICY',
        resourceId: 'sandbox',
        details: 'Test Mode Sandbox Initialized with 6 seed scenarios.',
        metadata: null,
        createdAt: now,
      },
    ])
    .onConflictDoNothing()
    .run();
}

function policyRows(organizationId: string, now: string) {
  const base = {
    organizationId,
    maximumRetryAttempts: INITIAL_TEST_POLICY.maximumRetryAttempts,
    maximumContactAttempts: INITIAL_TEST_POLICY.maximumContactAttempts,
    automaticRecoveryLimit: INITIAL_TEST_POLICY.automaticRecoveryLimit,
    highValueApprovalThreshold: INITIAL_TEST_POLICY.highValueApprovalThreshold,
    allowPlanDowngrades: INITIAL_TEST_POLICY.allowPlanDowngrades,
    allowedActions: INITIAL_TEST_POLICY.allowedActions,
    blockedActions: INITIAL_TEST_POLICY.blockedActions,
    requireApprovalForHighRisk: INITIAL_TEST_POLICY.requireApprovalForHighRisk,
    updatedAt: now,
  };
  return [
    { id: `pol_${organizationId}_TEST`, environment: 'TEST' as const, ...base },
    { id: `pol_${organizationId}_LIVE`, environment: 'LIVE' as const, ...base },
  ];
}

function merchantRows(organizationId: string, displayName: string, now: string) {
  return [
    {
      id: `merch_${organizationId}_test`,
      organizationId,
      name: `${displayName} (Test Store)`,
      razorpayKeyId: process.env.RAZORPAY_KEY_ID || null,
      environment: 'TEST' as const,
      connectionStatus: 'TEST_ONLY' as const,
      webhookConfigured: true,
      lastWebhookReceivedAt: now,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: `merch_${organizationId}_live`,
      organizationId,
      name: `${displayName} (Live)`,
      razorpayKeyId: process.env.RAZORPAY_KEY_ID || null,
      environment: 'LIVE' as const,
      connectionStatus: (process.env.RAZORPAY_KEY_ID
        ? 'CONNECTED'
        : 'DISCONNECTED') as 'CONNECTED' | 'DISCONNECTED',
      webhookConfigured: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),
      lastWebhookReceivedAt: null,
      createdAt: now,
      updatedAt: now,
    },
  ];
}

/**
 * Idempotent first-boot bootstrap: creates the demo organisation, its owner
 * login and the sandbox dataset — but only when no organisation exists at all.
 *
 * Set `SEED_DEMO_DATA=false` (recommended for production) to disable it.
 */
export async function ensureSeeded(db: AppDatabase): Promise<SeedResult | null> {
  if (!isSeedingEnabled()) return null;

  const existing = await db.select().from(schema.organizations).limit(1).all();
  if (existing.length > 0) return null;

  const now = new Date().toISOString();
  const organizationId = 'org_acme_demo';
  const demoUserEmail = process.env.SEED_DEMO_USER_EMAIL || 'founder@recoverybrain.in';
  const demoUserPassword = process.env.SEED_DEMO_USER_PASSWORD || 'Demo@1234';

  // Every statement issues on `tx`, so on a hosted (non-file) engine they all
  // commit together instead of escaping the transaction.
  await db.transaction(async (tx) => {
    await tx
      .insert(schema.organizations)
      .values({
        id: organizationId,
        name: 'Acme Technologies India',
        slug: 'acme-technologies',
        razorpayWebhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET || null,
        createdAt: now,
        updatedAt: now,
      })
      .run();

    await tx
      .insert(schema.users)
      .values({
        id: 'usr_demo_founder',
        email: demoUserEmail.toLowerCase(),
        name: 'Demo Founder',
        passwordHash: hashPassword(demoUserPassword),
        createdAt: now,
        updatedAt: now,
      })
      .run();

    await tx
      .insert(schema.memberships)
      .values({
        id: 'mem_demo_founder',
        userId: 'usr_demo_founder',
        organizationId,
        role: 'owner',
        createdAt: now,
      })
      .run();

    await tx.insert(schema.merchants).values(merchantRows(organizationId, 'Acme Technologies India', now)).run();
    await tx.insert(schema.merchantPolicies).values(policyRows(organizationId, now)).run();
    await seedTestDataset(tx, organizationId);

    await tx
      .insert(schema.auditLogs)
      .values({
        id: 'aud_seed_live_1',
        organizationId,
        environment: 'LIVE' as const,
        actorType: 'SYSTEM',
        actorId: 'SYSTEM',
        action: 'LIVE_ENVIRONMENT_READY',
        resourceType: 'MERCHANT',
        resourceId: `merch_${organizationId}_live`,
        details: 'Live Mode data pipeline listening for Razorpay webhook events.',
        metadata: null,
        createdAt: now,
      })
      .onConflictDoNothing()
      .run();
  });

  return { seeded: true, organizationId, demoUserEmail, demoUserPassword };
}

/**
 * Workspace scaffolding shared by registration and the first-boot seed.
 *
 * Runs on the handle it is given — inside registration that is the open
 * transaction, so merchants, policy and the sandbox dataset commit atomically
 * with the new organisation and give every workspace a usable TEST sandbox
 * instead of an empty dashboard.
 */
export async function createWorkspaceScaffolding(
  db: DbHandle,
  organizationId: string,
  displayName: string
): Promise<void> {
  const now = new Date().toISOString();
  await db
    .insert(schema.merchants)
    .values(merchantRows(organizationId, displayName, now))
    .onConflictDoNothing()
    .run();
  await db
    .insert(schema.merchantPolicies)
    .values(policyRows(organizationId, now))
    .onConflictDoNothing()
    .run();

  if (isSeedingEnabled()) {
    await seedTestDataset(db, organizationId);
  }
}
