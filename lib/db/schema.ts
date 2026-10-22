import {
  Merchant,
  Customer,
  Payment,
  Subscription,
  RecoveryCase,
  RecoveryActionRecord,
  AgentDecisionRecord,
  MerchantPolicy,
  StrategyOutcomeRecord,
  WebhookEventRecord,
  AuditLogRecord,
} from '@/types';

export interface DatabaseSchema {
  merchants: Merchant[];
  customers: Customer[];
  payments: Payment[];
  subscriptions: Subscription[];
  recoveryCases: RecoveryCase[];
  recoveryActions: RecoveryActionRecord[];
  agentDecisions: AgentDecisionRecord[];
  merchantPolicies: MerchantPolicy[];
  strategyOutcomes: StrategyOutcomeRecord[];
  webhookEvents: WebhookEventRecord[];
  auditLogs: AuditLogRecord[];
}
