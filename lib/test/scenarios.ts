import { PaymentMethod, FailureReason, CustomerSegment } from '@/types';

export interface TestScenario {
  id: string;
  name: string;
  badge: string;
  customerName: string;
  amount: number;
  failureReason: FailureReason;
  paymentMethod: PaymentMethod;
  segment: CustomerSegment;
  expectedClassification: string;
  expectedAction: string;
  expectedGuardrailStatus: 'APPROVED' | 'BLOCKED' | 'HUMAN_APPROVAL_REQUIRED';
  description: string;
  whyItMatters: string;
}

export const TEST_SCENARIOS: TestScenario[] = [
  {
    id: 'scenario_golden_rahul',
    name: '1. Golden Path: Rahul S. (₹4,999)',
    badge: 'GOLDEN DEMO SCENARIO',
    customerName: 'Rahul S.',
    amount: 4999,
    failureReason: 'Insufficient Funds',
    paymentMethod: 'UPI',
    segment: 'Loyal Customer',
    expectedClassification: 'RECOVERABLE',
    expectedAction: 'SEND_PAYMENT_LINK',
    expectedGuardrailStatus: 'APPROVED',
    description: '18-month loyal subscriber with 94% payment success experiencing temporary salary-cycle liquidity mismatch.',
    whyItMatters: 'Demonstrates why blind 24h retries fail, and how personalized 1-click UPI links at 8:15 PM recover ₹4,999 with 89% yield.',
  },
  {
    id: 'scenario_card_expired',
    name: '2. Card Lifecycle Expiration: Priya M. (₹12,999)',
    badge: 'LIFECYCLE RECOVERY',
    customerName: 'Priya M.',
    amount: 12999,
    failureReason: 'Card Expired',
    paymentMethod: 'Card',
    segment: 'High-Value Customer',
    expectedClassification: 'RECOVERABLE',
    expectedAction: 'SUGGEST_ALTERNATE_PAYMENT_METHOD',
    expectedGuardrailStatus: 'APPROVED',
    description: 'Quarterly enterprise subscriber with expired card validity requiring 1-click payment method migration.',
    whyItMatters: 'Prevents silent subscriber churn by delivering a zero-friction card replacement & UPI AutoPay link.',
  },
  {
    id: 'scenario_bank_downtime',
    name: '3. Transient Switch Downtime: Amit K. (₹999)',
    badge: 'GATEWAY FAILOVER',
    customerName: 'Amit K.',
    amount: 999,
    failureReason: 'Temporary Bank Failure',
    paymentMethod: 'NetBanking',
    segment: 'Regular Customer',
    expectedClassification: 'RECOVERABLE',
    expectedAction: 'SMART_RETRY_NOW',
    expectedGuardrailStatus: 'APPROVED',
    description: 'NPCI interbank switch timeout during peak traffic; zero credit risk.',
    whyItMatters: 'Secondary route auto-retry executes in <2 minutes rather than waiting 24 hours, recovering funds immediately.',
  },
  {
    id: 'scenario_human_review',
    name: '4. Multiple Retry Exhaustion: Neha R. (₹49,999)',
    badge: 'HUMAN SIGN-OFF REQUIRED',
    customerName: 'Neha R.',
    amount: 49999,
    failureReason: 'Multiple Retry Failure',
    paymentMethod: 'Card',
    segment: 'High-Value Customer',
    expectedClassification: 'POTENTIALLY_RECOVERABLE',
    expectedAction: 'ESCALATE_TO_HUMAN',
    expectedGuardrailStatus: 'HUMAN_APPROVAL_REQUIRED',
    description: 'High-value transaction exceeding retry limit policy ceiling.',
    whyItMatters: 'Demonstrates deterministic safety: AI cannot spam or retry exhausted accounts without manager authorization.',
  },
  {
    id: 'scenario_high_value_guardrail',
    name: '5. High-Value Policy Ceiling: Vikram Patel (₹85,000)',
    badge: 'POLICY CEILING BREACH',
    customerName: 'Vikram Patel',
    amount: 85000,
    failureReason: 'Insufficient Funds',
    paymentMethod: 'Mandate',
    segment: 'High-Value Customer',
    expectedClassification: 'RECOVERABLE',
    expectedAction: 'ESCALATE_TO_HUMAN',
    expectedGuardrailStatus: 'HUMAN_APPROVAL_REQUIRED',
    description: 'Enterprise invoice exceeding ₹45,000 autonomous recovery threshold.',
    whyItMatters: 'Proves merchant financial safety: High ticket transactions are held deterministically for manager review.',
  },
  {
    id: 'scenario_non_recoverable',
    name: '6. Permanent Velocity Block / Hard Decline',
    badge: 'STOP RECOVERY',
    customerName: 'Kunal B.',
    amount: 1499,
    failureReason: 'Bank Declined',
    paymentMethod: 'Card',
    segment: 'At-Risk Customer',
    expectedClassification: 'NON_RECOVERABLE',
    expectedAction: 'STOP_RECOVERY',
    expectedGuardrailStatus: 'APPROVED',
    description: 'Account flagged for high churn risk and permanent issuer block.',
    whyItMatters: 'The system knows when NOT to spend resources or harass customers on impossible recovery cases.',
  },
];
