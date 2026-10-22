import {
  Payment,
  Customer,
  RecoveryCase,
  MerchantPolicy,
  CaseStatus,
} from '@/types';
import { runDiagnosisAgent } from './diagnosisAgent';
import { runPredictionAgent } from './predictionAgent';
import { runCustomerContextAgent } from './customerContextAgent';
import { runStrategyAgent } from './strategyAgent';
import { runGuardrailAgent, DEFAULT_MERCHANT_POLICY } from './guardrailAgent';
import { createAuditLog } from '@/lib/db/audit';

export function orchestrateRecoveryCase(
  payment: Payment,
  customer?: Customer,
  policy: MerchantPolicy = DEFAULT_MERCHANT_POLICY
): RecoveryCase {
  // Step 1: Run Diagnosis
  const diagnosis = runDiagnosisAgent(payment, customer);

  // Step 2: Run Prediction
  const prediction = runPredictionAgent(payment, customer, diagnosis);

  // Step 3: Run Customer Context Analysis
  const customerContext = runCustomerContextAgent(customer);

  // Step 4: Run Strategy Agent (Compare options)
  const strategy = runStrategyAgent(payment, customer, diagnosis, prediction, customerContext);

  // Step 5: Run Guardrail Agent
  const guardrail = runGuardrailAgent(payment, strategy, policy);

  // Determine Overall Case Status
  let status: CaseStatus = 'RECOVERY_READY';
  if (diagnosis.classification === 'NON_RECOVERABLE' && prediction.recoveryProbability < 0.25) {
    status = 'NON_RECOVERABLE';
  } else if (guardrail.status === 'BLOCKED') {
    status = 'BLOCKED_BY_POLICY';
  } else if (guardrail.status === 'HUMAN_APPROVAL_REQUIRED') {
    status = 'APPROVAL_REQUIRED';
  } else if (payment.status === 'captured') {
    status = 'RECOVERED';
  }

  const caseId = `case_${payment.externalPaymentId.replace(/[^a-zA-Z0-9_]/g, '')}`;

  return {
    id: caseId,
    paymentId: payment.id || payment.externalPaymentId,
    customerId: customer?.id || payment.customerId,
    payment,
    customer: customer || {
      id: payment.customerId,
      externalCustomerId: payment.customerId,
      name: payment.customerName || 'Customer',
      email: `${payment.customerName.toLowerCase().replace(/[^a-z]/g, '')}@example.com`,
      phone: '+91 9800000000',
      lifetimeValue: payment.amount,
      subscriptionAgeMonths: 1,
      preferredPaymentMethod: payment.method,
      preferredPaymentWindow: '19:00-22:00',
      churnScore: 0.2,
      customerSegment: 'Regular Customer',
      successRate: 0.85,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    diagnosis,
    prediction,
    customerContext,
    strategy,
    guardrail,
    status,
    isDemoCase: payment.externalPaymentId.includes('test'),
    createdAt: payment.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}
