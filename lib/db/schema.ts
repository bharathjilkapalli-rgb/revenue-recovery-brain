import {
  sqliteTable,
  text,
  integer,
  real,
  uniqueIndex,
  index,
  primaryKey,
} from 'drizzle-orm/sqlite-core';
import type {
  RecoveryAction,
  CaseStatus,
  DiagnosisOutput,
  PredictionOutput,
  CustomerContextOutput,
  StrategyOutput,
  GuardrailOutput,
  ExecutionOutput,
} from '@/types';

const CASE_STATUSES = [
  'AI_ANALYZING',
  'RECOVERY_READY',
  'APPROVAL_REQUIRED',
  'PENDING_CUSTOMER_ACTION',
  'EXECUTING',
  'RECOVERED',
  'FAILED_RECOVERY',
  'NON_RECOVERABLE',
  'BLOCKED_BY_POLICY',
] as const satisfies readonly CaseStatus[];

/**
 * Drizzle schema — SQLite dialect today, Postgres-ready tomorrow.
 *
 * Design notes:
 *  - Every domain table carries `organizationId` (multi-tenancy) and
 *    `environment` (the TEST / LIVE switcher that already exists in the UI).
 *  - Agent outputs that are written once and read as a whole (diagnosis,
 *    strategy, guardrail, execution, ...) are JSON documents.
 *  - The two numbers that get aggregated for dashboards
 *    (`recoveryProbability`, `expectedRecoveryValue`) are denormalised into
 *    real columns so metrics can be SUMmed in SQL instead of hydrating rows.
 *    `store.ts` is the single writer that keeps them in sync with `prediction`.
 */

// ---------------------------------------------------------------------------
// Auth & tenancy
// ---------------------------------------------------------------------------

export const organizations = sqliteTable(
  'organizations',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    slug: text('slug').notNull(),
    /** Shared secret used to authenticate inbound Razorpay webhooks. */
    razorpayWebhookSecret: text('razorpay_webhook_secret'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => ({
    slugIdx: uniqueIndex('organizations_slug_idx').on(t.slug),
    webhookSecretIdx: uniqueIndex('organizations_webhook_secret_idx').on(
      t.razorpayWebhookSecret
    ),
  })
);

export const users = sqliteTable(
  'users',
  {
    id: text('id').primaryKey(),
    email: text('email').notNull(),
    name: text('name').notNull(),
    passwordHash: text('password_hash').notNull(),
    emailVerifiedAt: text('email_verified_at'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => ({
    emailIdx: uniqueIndex('users_email_idx').on(t.email),
  })
);

export type MemberRole = 'owner' | 'admin' | 'analyst' | 'viewer';

export const memberships = sqliteTable(
  'memberships',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    role: text('role', { enum: ['owner', 'admin', 'analyst', 'viewer'] })
      .notNull()
      .default('viewer'),
    createdAt: text('created_at').notNull(),
  },
  (t) => ({
    userOrgIdx: uniqueIndex('memberships_user_org_idx').on(t.userId, t.organizationId),
    orgIdx: index('memberships_org_idx').on(t.organizationId),
  })
);

export const sessions = sqliteTable(
  'sessions',
  {
    id: text('id').primaryKey(),
    /** SHA-256 of the cookie value — the raw token is never stored. */
    tokenHash: text('token_hash').notNull(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    expiresAt: text('expires_at').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => ({
    tokenIdx: uniqueIndex('sessions_token_hash_idx').on(t.tokenHash),
    userIdx: index('sessions_user_idx').on(t.userId),
  })
);

/**
 * Single-use tokens for password resets and email verification.
 *
 * Only the SHA-256 of the token is stored, so a database leak cannot be
 * replayed against real accounts. Consumed tokens are stamped (`used_at`)
 * rather than deleted so attempted replays are auditable.
 */
export const authTokens = sqliteTable(
  'auth_tokens',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    kind: text('kind', { enum: ['PASSWORD_RESET', 'EMAIL_VERIFY'] }).notNull(),
    tokenHash: text('token_hash').notNull(),
    expiresAt: text('expires_at').notNull(),
    usedAt: text('used_at'),
    createdAt: text('created_at').notNull(),
  },
  (t) => ({
    tokenIdx: uniqueIndex('auth_tokens_token_hash_idx').on(t.tokenHash),
    userIdx: index('auth_tokens_user_idx').on(t.userId),
  })
);

// ---------------------------------------------------------------------------
// Payments domain (organisation + environment scoped)
// ---------------------------------------------------------------------------

export const merchants = sqliteTable(
  'merchants',
  {
    id: text('id').notNull(),
    organizationId: text('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    razorpayKeyId: text('razorpay_key_id'),
    environment: text('environment', { enum: ['TEST', 'LIVE'] }).notNull(),
    connectionStatus: text('connection_status', {
      enum: ['CONNECTED', 'DISCONNECTED', 'TEST_ONLY'],
    }).notNull(),
    webhookConfigured: integer('webhook_configured', { mode: 'boolean' })
      .notNull()
      .default(false),
    lastWebhookReceivedAt: text('last_webhook_received_at'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.organizationId, t.id] }),
    orgEnvIdx: uniqueIndex('merchants_org_env_idx').on(t.organizationId, t.environment),
  })
);

export const customers = sqliteTable(
  'customers',
  {
    id: text('id').notNull(),
    organizationId: text('organization_id').notNull(),
    environment: text('environment', { enum: ['TEST', 'LIVE'] }).notNull(),
    externalCustomerId: text('external_customer_id').notNull(),
    name: text('name').notNull(),
    email: text('email').notNull(),
    phone: text('phone').notNull(),
    lifetimeValue: real('lifetime_value').notNull().default(0),
    subscriptionAgeMonths: integer('subscription_age_months').notNull().default(0),
    preferredPaymentMethod: text('preferred_payment_method', {
      enum: ['UPI', 'Card', 'NetBanking', 'Mandate', 'Wallet', 'EMI'],
    }).notNull(),
    preferredPaymentWindow: text('preferred_payment_window').notNull().default('19:00-22:00'),
    churnScore: real('churn_score').notNull().default(0),
    customerSegment: text('customer_segment').notNull(),
    successRate: real('success_rate').notNull().default(0),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.organizationId, t.id] }),
    orgEnvIdx: index('customers_org_env_idx').on(t.organizationId, t.environment),
    externalIdx: uniqueIndex('customers_org_external_idx').on(
      t.organizationId,
      t.environment,
      t.externalCustomerId
    ),
  })
);

export const payments = sqliteTable(
  'payments',
  {
    id: text('id').notNull(),
    organizationId: text('organization_id').notNull(),
    environment: text('environment', { enum: ['TEST', 'LIVE'] }).notNull(),
    externalPaymentId: text('external_payment_id').notNull(),
    externalOrderId: text('external_order_id'),
    customerId: text('customer_id').notNull(),
    customerName: text('customer_name').notNull(),
    amount: real('amount').notNull(),
    currency: text('currency').notNull().default('INR'),
    status: text('status', {
      enum: ['failed', 'authorized', 'captured', 'refunded', 'pending'],
    }).notNull(),
    method: text('method', {
      enum: ['UPI', 'Card', 'NetBanking', 'Mandate', 'Wallet', 'EMI'],
    }).notNull(),
    failureReason: text('failure_reason').notNull(),
    failureCode: text('failure_code'),
    retryCount: integer('retry_count').notNull().default(0),
    subscriptionId: text('subscription_id'),
    planName: text('plan_name'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.organizationId, t.id] }),
    orgEnvIdx: index('payments_org_env_idx').on(t.organizationId, t.environment),
    externalIdx: uniqueIndex('payments_org_external_idx').on(
      t.organizationId,
      t.environment,
      t.externalPaymentId
    ),
    customerIdx: index('payments_customer_idx').on(t.customerId),
  })
);

export const recoveryCases = sqliteTable(
  'recovery_cases',
  {
    // Composite PK: the same deterministic case id can exist in TEST and LIVE.
    id: text('id').notNull(),
    organizationId: text('organization_id').notNull(),
    environment: text('environment', { enum: ['TEST', 'LIVE'] }).notNull(),
    paymentId: text('payment_id').notNull(),
    customerId: text('customer_id').notNull(),

    status: text('status', { enum: [...CASE_STATUSES] }).notNull(),

    // Agent outputs stored as documents.
    diagnosis: text('diagnosis', { mode: 'json' }).$type<DiagnosisOutput>().notNull(),
    prediction: text('prediction', { mode: 'json' }).$type<PredictionOutput>().notNull(),
    customerContext: text('customer_context', { mode: 'json' })
      .$type<CustomerContextOutput>()
      .notNull(),
    strategy: text('strategy', { mode: 'json' }).$type<StrategyOutput>().notNull(),
    guardrail: text('guardrail', { mode: 'json' }).$type<GuardrailOutput>().notNull(),
    execution: text('execution', { mode: 'json' }).$type<ExecutionOutput>(),

    // Denormalised from `prediction` so dashboard metrics SUM in SQL.
    recoveryProbability: real('recovery_probability').notNull().default(0),
    expectedRecoveryValue: real('expected_recovery_value').notNull().default(0),

    actualRecoveredAmount: real('actual_recovered_amount'),
    isDemoCase: integer('is_demo_case', { mode: 'boolean' }).notNull().default(false),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.organizationId, t.id] }),
    orgEnvIdx: index('recovery_cases_org_env_idx').on(t.organizationId, t.environment),
    statusIdx: index('recovery_cases_status_idx').on(t.organizationId, t.environment, t.status),
    paymentIdx: index('recovery_cases_payment_idx').on(t.paymentId),
  })
);

export const merchantPolicies = sqliteTable(
  'merchant_policies',
  {
    id: text('id').notNull(),
    organizationId: text('organization_id').notNull(),
    environment: text('environment', { enum: ['TEST', 'LIVE'] }).notNull(),
    maximumRetryAttempts: integer('maximum_retry_attempts').notNull().default(3),
    maximumContactAttempts: integer('maximum_contact_attempts').notNull().default(3),
    automaticRecoveryLimit: real('automatic_recovery_limit').notNull().default(50000),
    highValueApprovalThreshold: real('high_value_approval_threshold').notNull().default(45000),
    allowPlanDowngrades: integer('allow_plan_downgrades', { mode: 'boolean' })
      .notNull()
      .default(true),
    allowedActions: text('allowed_actions', { mode: 'json' })
      .$type<RecoveryAction[]>()
      .notNull(),
    blockedActions: text('blocked_actions', { mode: 'json' })
      .$type<RecoveryAction[]>()
      .notNull(),
    requireApprovalForHighRisk: integer('require_approval_for_high_risk', { mode: 'boolean' })
      .notNull()
      .default(true),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.organizationId, t.id] }),
    orgEnvIdx: uniqueIndex('merchant_policies_org_env_idx').on(t.organizationId, t.environment),
  })
);

export const strategyOutcomes = sqliteTable(
  'strategy_outcomes',
  {
    id: text('id').notNull(),
    organizationId: text('organization_id').notNull(),
    environment: text('environment', { enum: ['TEST', 'LIVE'] }).notNull(),
    recoveryCaseId: text('recovery_case_id').notNull(),
    strategy: text('strategy').notNull(),
    customerSegment: text('customer_segment').notNull(),
    failureType: text('failure_type').notNull(),
    result: text('result', { enum: ['SUCCESS', 'FAILURE'] }).notNull(),
    recoveredAmount: real('recovered_amount').notNull().default(0),
    recoveryTimeSeconds: real('recovery_time_seconds').notNull().default(0),
    createdAt: text('created_at').notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.organizationId, t.id] }),
    orgEnvIdx: index('strategy_outcomes_org_env_idx').on(t.organizationId, t.environment),
    strategyIdx: index('strategy_outcomes_strategy_idx').on(t.strategy),
  })
);

export const webhookEvents = sqliteTable(
  'webhook_events',
  {
    id: text('id').notNull(),
    organizationId: text('organization_id').notNull(),
    environment: text('environment', { enum: ['TEST', 'LIVE'] }).notNull(),
    /** Idempotency key — unique per organisation, so redeliveries are rejected. */
    externalEventId: text('external_event_id').notNull(),
    eventType: text('event_type').notNull(),
    payload: text('payload', { mode: 'json' }).notNull(),
    signatureValid: integer('signature_valid', { mode: 'boolean' }).notNull(),
    processingStatus: text('processing_status', {
      enum: ['PROCESSED', 'FAILED', 'ALREADY_PROCESSED', 'SKIPPED'],
    }).notNull(),
    receivedAt: text('received_at').notNull(),
    processedAt: text('processed_at'),
    error: text('error'),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.organizationId, t.id] }),
    // The database, not application memory, is the source of truth for dedupe.
    orgEventIdx: uniqueIndex('webhook_events_org_event_idx').on(
      t.organizationId,
      t.externalEventId
    ),
    receivedIdx: index('webhook_events_received_idx').on(t.organizationId, t.receivedAt),
  })
);

export const auditLogs = sqliteTable(
  'audit_logs',
  {
    id: text('id').notNull(),
    organizationId: text('organization_id').notNull(),
    environment: text('environment', { enum: ['TEST', 'LIVE'] }).notNull(),
    actorType: text('actor_type', {
      enum: ['SYSTEM', 'AI_AGENT', 'MERCHANT_USER', 'WEBHOOK'],
    }).notNull(),
    actorId: text('actor_id').notNull(),
    action: text('action').notNull(),
    resourceType: text('resource_type', {
      enum: ['PAYMENT', 'RECOVERY_CASE', 'POLICY', 'WEBHOOK', 'PAYMENT_LINK', 'MERCHANT'],
    }).notNull(),
    resourceId: text('resource_id').notNull(),
    details: text('details').notNull(),
    metadata: text('metadata', { mode: 'json' }),
    createdAt: text('created_at').notNull(),
  },
  (t) => ({
    pk: primaryKey({ columns: [t.organizationId, t.id] }),
    orgEnvIdx: index('audit_logs_org_env_idx').on(t.organizationId, t.environment),
    createdIdx: index('audit_logs_created_idx').on(t.organizationId, t.environment, t.createdAt),
  })
);

export type Organization = typeof organizations.$inferSelect;
export type User = typeof users.$inferSelect;
export type Membership = typeof memberships.$inferSelect;
export type SessionRow = typeof sessions.$inferSelect;
