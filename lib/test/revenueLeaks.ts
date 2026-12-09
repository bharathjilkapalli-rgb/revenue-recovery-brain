import type { RevenueLeakItem } from '@/types';

/**
 * Static UI fixtures for the "revenue leak" cards shown in TEST mode.
 *
 * Kept apart from `demoData.ts` (which pulls in the whole agent pipeline) so
 * the browser bundle never ships the server-side orchestration code.
 */
export const TEST_REVENUE_LEAKS: RevenueLeakItem[] = [
  {
    id: 'leak_test_1',
    title: 'Recurring Subscription Card Expiry Cluster',
    potentialRevenueAtRisk: 285000,
    primaryCause:
      '187 Visa/Mastercard cards expired in the end-of-month cycle causing recurring auto-debit drops.',
    affectedCustomersCount: 187,
    predictedRecoverable: 224000,
    urgency: 'HIGH',
    suggestedAction:
      'Batch dispatch 1-click Razorpay UPI AutoPay migration link with tokenized authentication.',
    isDataBacked: true,
  },
  {
    id: 'leak_test_2',
    title: 'HDFC Bank Switch 3DS Gateway Degradation',
    potentialRevenueAtRisk: 142000,
    primaryCause: 'Intermittent 3DS authentication timeouts during peak banking traffic.',
    affectedCustomersCount: 64,
    predictedRecoverable: 131000,
    urgency: 'CRITICAL',
    suggestedAction:
      'Activate smart retry switch routing to ICICI/Axis gateway failover routes.',
    isDataBacked: true,
  },
];
