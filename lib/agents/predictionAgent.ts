import { Payment, Customer, DiagnosisOutput, PredictionOutput } from '@/types';

export function runPredictionAgent(
  payment: Payment,
  customer: Customer | undefined,
  diagnosis: DiagnosisOutput
): PredictionOutput {
  // Base recoverability by failure reason
  let baseScore = 0.65;
  switch (payment.failureReason) {
    case 'Card Expired':
      baseScore = 0.88;
      break;
    case 'Temporary Bank Failure':
    case 'Network Timeout':
      baseScore = 0.92;
      break;
    case 'Insufficient Funds':
      baseScore = (customer?.subscriptionAgeMonths || 1) > 4 ? 0.85 : 0.68;
      break;
    case 'Authentication Failed':
      baseScore = 0.82;
      break;
    case 'Recurring Payment Failed':
      baseScore = 0.79;
      break;
    case 'Payment Abandoned':
      baseScore = 0.74;
      break;
    case 'Multiple Retry Failure':
      baseScore = 0.42;
      break;
    case 'Bank Declined':
      baseScore = 0.60;
      break;
    default:
      baseScore = 0.50;
  }

  // Adjust for customer signals if available
  let historyBonus = 0;
  let loyaltyBonus = 0;
  let churnPenalty = 0;

  if (customer) {
    historyBonus = (customer.successRate - 0.5) * 0.20; // -0.1 to +0.1
    loyaltyBonus = Math.min(customer.subscriptionAgeMonths / 24, 1) * 0.12; // 0 to +0.12
    churnPenalty = customer.churnScore * 0.30; // 0 to -0.30
  }

  const diagnosisAdjustment = (diagnosis.confidence - 0.5) * 0.1;

  let calculatedProb = baseScore + historyBonus + loyaltyBonus + diagnosisAdjustment - churnPenalty;

  // Strict Validation: Clamp between 0.10 and 0.98
  calculatedProb = Math.max(0.10, Math.min(0.98, Math.round(calculatedProb * 100) / 100));

  // Strict Validation: Clamp expected recovery value between 0 and payment amount
  const expectedRecoveryValue = Math.min(
    payment.amount,
    Math.max(0, Math.round(payment.amount * calculatedProb))
  );

  // Customer Value Tier
  const ltv = customer?.lifetimeValue || payment.amount;
  let customerValue: 'HIGH' | 'MEDIUM' | 'LOW' = 'MEDIUM';
  if (ltv >= 25000 || payment.amount >= 15000 || customer?.customerSegment === 'High-Value Customer') {
    customerValue = 'HIGH';
  } else if (ltv < 5000 && payment.amount < 1500) {
    customerValue = 'LOW';
  }

  // Churn Risk
  let churnRisk: 'LOW' | 'MEDIUM' | 'HIGH' = 'LOW';
  if ((customer?.churnScore || 0) > 0.65) {
    churnRisk = 'HIGH';
  } else if ((customer?.churnScore || 0) > 0.35) {
    churnRisk = 'MEDIUM';
  }

  // Priority
  let priority: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' = 'MEDIUM';
  if (payment.amount >= 25000 || (customerValue === 'HIGH' && calculatedProb > 0.75)) {
    priority = 'CRITICAL';
  } else if (calculatedProb >= 0.80 || payment.amount >= 4000) {
    priority = 'HIGH';
  } else if (calculatedProb < 0.40) {
    priority = 'LOW';
  }

  return {
    recoveryProbability: calculatedProb,
    expectedRecoveryValue,
    customerValue,
    churnRisk,
    priority,
  };
}
