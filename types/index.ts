export type AppEnvironment = 'TEST' | 'LIVE';

export type PaymentMethod = 'UPI' | 'Card' | 'NetBanking' | 'Mandate' | 'Wallet' | 'EMI';

export type FailureReason = 
  | 'Insufficient Funds'
  | 'Card Expired'
  | 'Bank Declined'
  | 'Temporary Bank Failure'
  | 'Network Timeout'
  | 'Authentication Failed'
  | 'Recurring Payment Failed'
  | 'Multiple Retry Failure'
  | 'Payment Abandoned'
  | 'Unknown Decline';

export type CustomerSegment = 
  | 'Loyal Customer'
  | 'High-Value Customer'
  | 'Regular Customer'
  | 'New Customer'
  | 'At-Risk Customer'
  | 'Likely Churn';

export type RecoveryAction = 
  | 'SEND_PAYMENT_LINK'
  | 'SMART_RETRY_NOW'
  | 'RETRY_AT_OPTIMAL_TIME'
  | 'SUGGEST_ALTERNATE_PAYMENT_METHOD'
  | 'SEND_PERSONALIZED_REMINDER'
  | 'OFFER_PLAN_DOWNGRADE'
  | 'ESCALATE_TO_HUMAN'
  | 'STOP_RECOVERY';

export type GuardrailStatus = 'APPROVED' | 'BLOCKED' | 'HUMAN_APPROVAL_REQUIRED';

export type CaseStatus = 
  | 'AI_ANALYZING'
  | 'RECOVERY_READY'
  | 'APPROVAL_REQUIRED'
  | 'PENDING_CUSTOMER_ACTION'
  | 'EXECUTING'
  | 'RECOVERED'
  | 'FAILED_RECOVERY'
  | 'NON_RECOVERABLE'
  | 'BLOCKED_BY_POLICY';

export type DiagnosisClassification = 
  | 'RECOVERABLE'
  | 'POTENTIALLY_RECOVERABLE'
  | 'NON_RECOVERABLE'
  | 'UNKNOWN';

export interface Merchant {
  id: string;
  name: string;
  razorpayKeyId?: string;
  environment: AppEnvironment;
  connectionStatus: 'CONNECTED' | 'DISCONNECTED' | 'TEST_ONLY';
  webhookConfigured: boolean;
  lastWebhookReceivedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Customer {
  id: string;
  externalCustomerId: string;
  name: string;
  email: string;
  phone: string;
  lifetimeValue: number;
  subscriptionAgeMonths: number;
  preferredPaymentMethod: PaymentMethod;
  preferredPaymentWindow: string; // e.g. "19:00-22:00"
  churnScore: number; // 0 to 1
  customerSegment: CustomerSegment;
  successRate: number; // e.g. 0.94
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  externalPaymentId: string;
  externalOrderId?: string;
  customerId: string;
  customerName: string;
  amount: number;
  currency: string;
  status: 'failed' | 'authorized' | 'captured' | 'refunded' | 'pending';
  method: PaymentMethod;
  failureReason: FailureReason;
  failureCode?: string;
  retryCount: number;
  subscriptionId?: string;
  planName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Subscription {
  id: string;
  externalSubscriptionId: string;
  customerId: string;
  status: 'active' | 'halted' | 'pending' | 'cancelled' | 'completed';
  planName: string;
  planAmount: number;
  nextChargeAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface DiagnosisOutput {
  rootCause: string;
  classification: DiagnosisClassification;
  confidence: number;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  explanation: string;
  isAiEnriched?: boolean;
}

export interface PredictionOutput {
  recoveryProbability: number;
  expectedRecoveryValue: number;
  customerValue: 'HIGH' | 'MEDIUM' | 'LOW';
  churnRisk: 'LOW' | 'MEDIUM' | 'HIGH';
  priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface CustomerContextOutput {
  preferredPaymentMethod: PaymentMethod;
  optimalPaymentWindow: string;
  previousSuccessfulRecovery: string;
  customerLoyalty: 'HIGH' | 'MEDIUM' | 'LOW';
  behavioralRecommendation: string;
  insights: string[];
  isSparseData?: boolean;
}

export interface StrategyOption {
  action: RecoveryAction;
  label: string;
  recoveryProbability: number;
  expectedValue: number;
  confidence: number;
  reasoning: string;
  estimatedTimeToRecover: string;
}

export interface StrategyOutput {
  recommendedAction: RecoveryAction;
  scheduledTime: string;
  recoveryProbability: number;
  expectedRecoveryValue: number;
  confidence: number;
  reasoning: string;
  alternativeActions: StrategyOption[];
}

export interface GuardrailOutput {
  status: GuardrailStatus;
  violations: string[];
  requiresHumanApproval: boolean;
  reason: string;
}

export interface ExecutionStep {
  id: string;
  title: string;
  detail: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  timestamp?: string;
}

export interface ExecutionOutput {
  status: 'SUCCESS' | 'PENDING_CUSTOMER_ACTION' | 'FAILED';
  recoveryChannel: 'UPI_LINK' | 'WHATSAPP' | 'SMS' | 'EMAIL' | 'AUTORETRY';
  messagePreview: string;
  paymentLinkUrl?: string;
  paymentLinkId?: string;
  timeElapsedSeconds: number;
  recoveredAmount?: number;
  executionTimestamp: string;
  steps: ExecutionStep[];
}

export interface RecoveryCase {
  id: string;
  paymentId: string;
  customerId: string;
  payment: Payment;
  customer: Customer;
  diagnosis: DiagnosisOutput;
  prediction: PredictionOutput;
  customerContext: CustomerContextOutput;
  strategy: StrategyOutput;
  guardrail: GuardrailOutput;
  execution?: ExecutionOutput;
  status: CaseStatus;
  actualRecoveredAmount?: number;
  isDemoCase?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface RecoveryActionRecord {
  id: string;
  recoveryCaseId: string;
  strategy: RecoveryAction;
  status: 'REQUESTED' | 'APPROVED' | 'EXECUTED' | 'COMPLETED' | 'BLOCKED' | 'FAILED';
  requestedAt: string;
  approvedAt?: string;
  executedAt?: string;
  completedAt?: string;
  result?: 'SUCCESS' | 'FAILURE' | 'PENDING';
  externalReference?: string;
  metadata?: Record<string, unknown>;
}

export interface AgentDecisionRecord {
  id: string;
  recoveryCaseId: string;
  agentName: 'Diagnosis Agent' | 'Prediction Agent' | 'Customer Agent' | 'Strategy Agent' | 'Guardrail Agent' | 'Execution Agent' | 'Learning Loop';
  inputContext: Record<string, unknown>;
  output: Record<string, unknown>;
  confidence: number;
  createdAt: string;
}

export interface AgentActivityLog {
  id: string;
  timestamp: string;
  agentName: string;
  caseId: string;
  action: string;
  latencyMs: number;
  status: 'SUCCESS' | 'WARN' | 'POLICY_BLOCKED';
  payload?: unknown;
}

export interface MerchantPolicy {
  id?: string;
  merchantId?: string;
  maximumRetryAttempts: number;
  maximumContactAttempts: number;
  automaticRecoveryLimit: number;
  highValueApprovalThreshold: number;
  allowPlanDowngrades: boolean;
  allowedActions: RecoveryAction[];
  blockedActions: RecoveryAction[];
  requireApprovalForHighRisk: boolean;
  updatedAt: string;
}

export interface StrategyOutcomeRecord {
  id: string;
  recoveryCaseId: string;
  strategy: RecoveryAction;
  customerSegment: CustomerSegment;
  failureType: FailureReason;
  result: 'SUCCESS' | 'FAILURE';
  recoveredAmount: number;
  recoveryTimeSeconds: number;
  createdAt: string;
}

export interface WebhookEventRecord {
  id: string;
  externalEventId: string;
  eventType: string;
  payload: unknown;
  signatureValid: boolean;
  processingStatus: 'PROCESSED' | 'FAILED' | 'ALREADY_PROCESSED' | 'SKIPPED';
  receivedAt: string;
  processedAt?: string;
  error?: string;
}

export interface AuditLogRecord {
  id: string;
  actorType: 'SYSTEM' | 'AI_AGENT' | 'MERCHANT_USER' | 'WEBHOOK';
  actorId: string;
  action: string;
  resourceType: 'PAYMENT' | 'RECOVERY_CASE' | 'POLICY' | 'WEBHOOK' | 'PAYMENT_LINK' | 'MERCHANT';
  resourceId: string;
  details: string;
  metadata?: Record<string, unknown>;
  createdAt: string;
}

export interface StrategyPerformanceStat {
  strategy: RecoveryAction;
  label: string;
  successRate: number;
  totalCases: number;
  recoveredCount: number;
  totalRevenueRecovered: number;
  averageRecoveryTimeMinutes: number;
  historicalConfidence: number;
  isRealData: boolean;
}

export interface CopilotMessage {
  id: string;
  sender: 'merchant' | 'ai';
  text: string;
  timestamp: string;
  quickActions?: {
    label: string;
    action: string;
    payload?: unknown;
  }[];
  structuredData?: {
    type: 'breakdown' | 'strategy_list' | 'leak_alert' | 'execution_summary';
    title: string;
    items: { label: string; value: string; badge?: string }[];
  };
}

export interface RevenueLeakItem {
  id: string;
  title: string;
  potentialRevenueAtRisk: number;
  primaryCause: string;
  affectedCustomersCount: number;
  predictedRecoverable: number;
  urgency: 'HIGH' | 'CRITICAL' | 'MEDIUM';
  suggestedAction: string;
  isDataBacked: boolean;
}

export interface MetricExplainability {
  metricKey: 'revenueAtRisk' | 'predictedRecoverable' | 'recoveryRate' | 'aiImpactRate';
  label: string;
  currentValueFormatted: string;
  formula: string;
  activeCaseCount: number;
  totalCasesEvaluated: number;
  dataSourceDescription: string;
  lastCalculatedAt: string;
  isDemoData: boolean;
}
