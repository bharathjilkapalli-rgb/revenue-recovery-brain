import {
  Payment,
  Customer,
  DiagnosisOutput,
  PredictionOutput,
  CustomerContextOutput,
  StrategyOutput,
  StrategyOption,
} from '@/types';

export function runStrategyAgent(
  payment: Payment,
  customer: Customer | undefined,
  diagnosis: DiagnosisOutput,
  prediction: PredictionOutput,
  context: CustomerContextOutput
): StrategyOutput {
  const alternatives: StrategyOption[] = [];

  const failureReason = payment.failureReason;
  const preferredMethod = context.preferredPaymentMethod;
  const optimalTime = context.optimalPaymentWindow.split('-')[0] || '20:15';

  // Strategy 1: Send Payment Link
  const linkProb = Math.min(0.95, prediction.recoveryProbability + 0.05);
  alternatives.push({
    action: 'SEND_PAYMENT_LINK',
    label: `Send Personalized ${preferredMethod} Payment Link`,
    recoveryProbability: linkProb,
    expectedValue: Math.round(payment.amount * linkProb),
    confidence: 0.91,
    reasoning: `${preferredMethod} is customer's preferred payment rail. 1-click conversational link recovery achieves highest completion.`,
    estimatedTimeToRecover: '15-45 minutes',
  });

  // Strategy 2: Retry at Optimal Salary/Liquidity Window
  const retryWindowProb = Math.max(0.35, prediction.recoveryProbability - 0.12);
  alternatives.push({
    action: 'RETRY_AT_OPTIMAL_TIME',
    label: `Smart Auto-Debit at Optimal Window (${context.optimalPaymentWindow})`,
    recoveryProbability: retryWindowProb,
    expectedValue: Math.round(payment.amount * retryWindowProb),
    confidence: 0.84,
    reasoning: `Aligns auto-debit attempt with customer's historical liquidity window (${context.optimalPaymentWindow} IST).`,
    estimatedTimeToRecover: '2-4 hours',
  });

  // Strategy 3: Immediate Smart Gateway Retry
  const smartRetryProb = failureReason === 'Network Timeout' || failureReason === 'Temporary Bank Failure'
    ? Math.min(0.92, prediction.recoveryProbability + 0.08)
    : Math.max(0.25, prediction.recoveryProbability - 0.35);

  alternatives.push({
    action: 'SMART_RETRY_NOW',
    label: 'Immediate Smart Gateway Route Failover',
    recoveryProbability: smartRetryProb,
    expectedValue: Math.round(payment.amount * smartRetryProb),
    confidence: failureReason === 'Network Timeout' ? 0.92 : 0.65,
    reasoning: failureReason === 'Network Timeout' || failureReason === 'Temporary Bank Failure'
      ? 'Transient network or switch decline. Failover routing to secondary gateway switch has 90%+ success.'
      : 'Immediate retry ignores customer liquidity timing and risks hitting bank rate caps.',
    estimatedTimeToRecover: 'Instant (< 2 mins)',
  });

  // Strategy 4: Payment Method Update Link
  if (failureReason === 'Card Expired' || failureReason === 'Recurring Payment Failed') {
    const altMethodProb = 0.94;
    alternatives.unshift({
      action: 'SUGGEST_ALTERNATE_PAYMENT_METHOD',
      label: 'Request Card Update / UPI AutoPay Switch',
      recoveryProbability: altMethodProb,
      expectedValue: Math.round(payment.amount * altMethodProb),
      confidence: 0.95,
      reasoning: 'Card validity lifecycle expired. Prompting customer to attach replacement card or migrate to UPI AutoPay resolves permanent failure.',
      estimatedTimeToRecover: '1-3 hours',
    });
  }

  // Strategy 5: Human Manager Escalation (for high value or critical priority)
  if (payment.amount >= 40000 || failureReason === 'Multiple Retry Failure' || prediction.priority === 'CRITICAL') {
    alternatives.push({
      action: 'ESCALATE_TO_HUMAN',
      label: 'VIP Dedicated Account Manager Outreach',
      recoveryProbability: 0.88,
      expectedValue: Math.round(payment.amount * 0.88),
      confidence: 0.90,
      reasoning: 'High-value enterprise transaction at risk. Dedicated merchant success manager outreach protects enterprise LTV.',
      estimatedTimeToRecover: '4-8 hours',
    });
  }

  // Strategy 6: Stop Recovery (if non-recoverable)
  if (diagnosis.classification === 'NON_RECOVERABLE') {
    alternatives.unshift({
      action: 'STOP_RECOVERY',
      label: 'Cease Automated Recovery (Hard Decline)',
      recoveryProbability: 0.05,
      expectedValue: 0,
      confidence: 0.96,
      reasoning: 'Account flagged for permanent issuer block. Ceasing automated retries preserves bank health and prevents spam.',
      estimatedTimeToRecover: 'N/A',
    });
  }

  // Sort descending by recovery probability
  alternatives.sort((a, b) => b.recoveryProbability - a.recoveryProbability);

  const best = alternatives[0];

  let scheduledTime = 'Immediate';
  if (best.action === 'RETRY_AT_OPTIMAL_TIME' || best.action === 'SEND_PAYMENT_LINK') {
    scheduledTime = optimalTime;
  }

  return {
    recommendedAction: best.action,
    scheduledTime,
    recoveryProbability: best.recoveryProbability,
    expectedRecoveryValue: best.expectedValue,
    confidence: best.confidence,
    reasoning: best.reasoning,
    alternativeActions: alternatives,
  };
}
