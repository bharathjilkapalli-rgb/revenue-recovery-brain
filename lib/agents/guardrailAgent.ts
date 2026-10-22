import {
  Payment,
  StrategyOutput,
  MerchantPolicy,
  GuardrailOutput,
} from '@/types';

export const DEFAULT_MERCHANT_POLICY: MerchantPolicy = {
  maximumRetryAttempts: 3,
  maximumContactAttempts: 3,
  automaticRecoveryLimit: 50000,
  highValueApprovalThreshold: 45000,
  allowPlanDowngrades: true,
  allowedActions: [
    'SEND_PAYMENT_LINK',
    'SMART_RETRY_NOW',
    'RETRY_AT_OPTIMAL_TIME',
    'SUGGEST_ALTERNATE_PAYMENT_METHOD',
    'SEND_PERSONALIZED_REMINDER',
    'OFFER_PLAN_DOWNGRADE',
    'ESCALATE_TO_HUMAN',
    'STOP_RECOVERY',
  ],
  blockedActions: [],
  requireApprovalForHighRisk: true,
  updatedAt: new Date().toISOString(),
};

export function runGuardrailAgent(
  payment: Payment,
  strategy: StrategyOutput,
  policy: MerchantPolicy = DEFAULT_MERCHANT_POLICY
): GuardrailOutput {
  const violations: string[] = [];
  let requiresHumanApproval = false;

  // Check 1: Explicitly Blocked Actions
  if (policy.blockedActions && policy.blockedActions.includes(strategy.recommendedAction)) {
    violations.push(`Strategy "${strategy.recommendedAction}" is explicitly disabled by merchant security policy.`);
  }

  // Check 2: Allowed Actions Whitelist
  if (!policy.allowedActions.includes(strategy.recommendedAction)) {
    violations.push(`Strategy "${strategy.recommendedAction}" is not in the merchant-permitted whitelist.`);
  }

  // Check 3: Max Retry Limit
  if (
    (strategy.recommendedAction === 'SMART_RETRY_NOW' || strategy.recommendedAction === 'RETRY_AT_OPTIMAL_TIME') &&
    payment.retryCount >= policy.maximumRetryAttempts
  ) {
    violations.push(`Exceeds maximum permitted automatic retries (${policy.maximumRetryAttempts} attempts limit reached).`);
  }

  // Check 4: High-Value Approval Threshold
  if (payment.amount >= policy.highValueApprovalThreshold) {
    requiresHumanApproval = true;
    violations.push(`Payment amount (₹${payment.amount.toLocaleString('en-IN')}) meets or exceeds high-value threshold (₹${policy.highValueApprovalThreshold.toLocaleString('en-IN')}).`);
  }

  // Check 5: Automatic Autonomous Execution Ceiling
  if (payment.amount > policy.automaticRecoveryLimit) {
    requiresHumanApproval = true;
    violations.push(`Amount exceeds autonomous execution limit (₹${policy.automaticRecoveryLimit.toLocaleString('en-IN')}).`);
  }

  // Check 6: Action is ESCALATE_TO_HUMAN
  if (strategy.recommendedAction === 'ESCALATE_TO_HUMAN') {
    requiresHumanApproval = true;
  }

  // Determine Output State
  if (violations.some(v => v.includes('disabled') || v.includes('not in the merchant-permitted') || v.includes('maximum permitted automatic retries'))) {
    return {
      status: 'BLOCKED',
      violations,
      requiresHumanApproval: true,
      reason: violations[0] || 'Proposed strategy violates merchant safety policies and has been blocked.',
    };
  }

  if (requiresHumanApproval) {
    return {
      status: 'HUMAN_APPROVAL_REQUIRED',
      violations,
      requiresHumanApproval: true,
      reason: violations[0] || 'Merchant policy requires human manager sign-off before executing high-impact recovery.',
    };
  }

  return {
    status: 'APPROVED',
    violations: [],
    requiresHumanApproval: false,
    reason: 'Action complies with all merchant-defined recovery limits, retry caps, and authorization policies.',
  };
}
