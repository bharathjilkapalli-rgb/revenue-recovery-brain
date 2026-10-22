import { Customer, CustomerContextOutput, PaymentMethod } from '@/types';

export function runCustomerContextAgent(customer?: Customer): CustomerContextOutput {
  if (!customer) {
    return {
      preferredPaymentMethod: 'UPI' as PaymentMethod,
      optimalPaymentWindow: '19:00-22:00',
      previousSuccessfulRecovery: 'PAYMENT_LINK',
      customerLoyalty: 'MEDIUM',
      behavioralRecommendation: 'SEND_PAYMENT_LINK',
      insights: [
        'New customer profile: insufficient historical transaction patterns.',
        'Defaulting to high-conversion UPI 1-click payment link during peak evening window (19:00-22:00 IST).',
      ],
      isSparseData: true,
    };
  }

  const loyalty: 'HIGH' | 'MEDIUM' | 'LOW' = 
    customer.subscriptionAgeMonths >= 12 || customer.customerSegment === 'Loyal Customer' || customer.customerSegment === 'High-Value Customer'
      ? 'HIGH'
      : customer.subscriptionAgeMonths >= 4 ? 'MEDIUM' : 'LOW';

  let prevRecovery = 'PAYMENT_LINK';
  if (customer.preferredPaymentMethod === 'UPI') {
    prevRecovery = 'UPI_PAYMENT_LINK';
  } else if (customer.preferredPaymentMethod === 'Card') {
    prevRecovery = 'UPDATE_CARD_METHOD';
  } else if (customer.preferredPaymentMethod === 'NetBanking') {
    prevRecovery = 'SMART_RETRY';
  }

  const insights: string[] = [
    `Preferred payment rail: ${customer.preferredPaymentMethod} (${(customer.successRate * 100).toFixed(0)}% historical completion rate).`,
    `Optimal engagement window: ${customer.preferredPaymentWindow} IST based on prior successful authorizations.`,
    `Customer tenure: ${customer.subscriptionAgeMonths} active billing cycles with ₹${customer.lifetimeValue.toLocaleString('en-IN')} cumulative LTV.`,
  ];

  if (customer.churnScore > 0.5) {
    insights.push('Elevated churn risk detected: avoid repeated friction; prioritize frictionless 1-click recovery.');
  }

  let recommendation = 'SEND_PAYMENT_LINK_AT_OPTIMAL_TIME';
  if (customer.preferredPaymentMethod === 'UPI') {
    recommendation = 'SEND_UPI_DIRECT_LINK_AT_OPTIMAL_TIME';
  } else if (customer.churnScore > 0.6) {
    recommendation = 'OFFER_SPECIAL_RECOVERY_INCENTIVE_OR_DOWNGRADE';
  }

  return {
    preferredPaymentMethod: customer.preferredPaymentMethod,
    optimalPaymentWindow: customer.preferredPaymentWindow,
    previousSuccessfulRecovery: prevRecovery,
    customerLoyalty: loyalty,
    behavioralRecommendation: recommendation,
    insights,
    isSparseData: false,
  };
}
