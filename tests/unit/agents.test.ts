import { describe, it } from 'node:test';
import { expect } from 'expect';
import {
  DEFAULT_MERCHANT_POLICY,
  runGuardrailAgent,
} from '@/lib/agents/guardrailAgent';
import { orchestrateRecoveryCase } from '@/lib/agents/orchestrator';
import {
  INITIAL_TEST_CUSTOMERS,
  INITIAL_TEST_PAYMENTS,
  INITIAL_TEST_POLICY,
} from '@/lib/test/demoData';
import type { MerchantPolicy, RecoveryAction, StrategyOutput } from '@/types';

const payment = INITIAL_TEST_PAYMENTS[0];
const customer = INITIAL_TEST_CUSTOMERS[0];

function strategyWith(action: RecoveryAction): StrategyOutput {
  const base = orchestrateRecoveryCase(payment, customer, DEFAULT_MERCHANT_POLICY);
  return { ...base.strategy, recommendedAction: action };
}

describe('guardrail agent', () => {
  it('approves a compliant action under the default policy', () => {
    const result = runGuardrailAgent(payment, strategyWith('SEND_PAYMENT_LINK'));
    expect(result.status).toBe('APPROVED');
    expect(result.requiresHumanApproval).toBe(false);
    expect(result.violations).toEqual([]);
  });

  it('blocks an explicitly disabled action', () => {
    const policy: MerchantPolicy = {
      ...DEFAULT_MERCHANT_POLICY,
      blockedActions: ['SEND_PAYMENT_LINK'],
    };
    const result = runGuardrailAgent(payment, strategyWith('SEND_PAYMENT_LINK'), policy);
    expect(result.status).toBe('BLOCKED');
    expect(result.violations[0]).toMatch(/explicitly disabled/);
  });

  it('blocks an action outside the allowed whitelist', () => {
    const policy: MerchantPolicy = {
      ...DEFAULT_MERCHANT_POLICY,
      allowedActions: ['SMART_RETRY_NOW'],
    };
    const result = runGuardrailAgent(payment, strategyWith('SEND_PAYMENT_LINK'), policy);
    expect(result.status).toBe('BLOCKED');
    expect(result.violations.some((v) => v.includes('whitelist'))).toBe(true);
  });

  it('blocks retries once the retry cap is reached', () => {
    const exhausted = { ...payment, retryCount: DEFAULT_MERCHANT_POLICY.maximumRetryAttempts };
    const result = runGuardrailAgent(exhausted, strategyWith('SMART_RETRY_NOW'));
    expect(result.status).toBe('BLOCKED');
    expect(result.violations.some((v) => v.includes('automatic retries'))).toBe(true);
  });

  it('requires human approval at or above the high-value threshold', () => {
    const policy: MerchantPolicy = {
      ...DEFAULT_MERCHANT_POLICY,
      highValueApprovalThreshold: 1_000,
    };
    const result = runGuardrailAgent(payment, strategyWith('SEND_PAYMENT_LINK'), policy);
    expect(result.status).toBe('HUMAN_APPROVAL_REQUIRED');
    expect(result.requiresHumanApproval).toBe(true);
  });

  it('requires human approval for escalations', () => {
    const result = runGuardrailAgent(payment, strategyWith('ESCALATE_TO_HUMAN'));
    expect(result.status).toBe('HUMAN_APPROVAL_REQUIRED');
  });

  it('requires human approval above the autonomous execution ceiling', () => {
    const policy: MerchantPolicy = {
      ...DEFAULT_MERCHANT_POLICY,
      automaticRecoveryLimit: 100,
    };
    const result = runGuardrailAgent(payment, strategyWith('SEND_PAYMENT_LINK'), policy);
    expect(result.status).toBe('HUMAN_APPROVAL_REQUIRED');
    expect(result.violations.some((v) => v.includes('autonomous execution limit'))).toBe(true);
  });
});

describe('orchestrator pipeline', () => {
  it('produces a fully reasoned case with the default policy', () => {
    const recoveryCase = orchestrateRecoveryCase(
      payment,
      customer,
      INITIAL_TEST_POLICY
    );

    expect(recoveryCase.payment.id).toBe(payment.id);
    expect(recoveryCase.customer.id).toBe(customer.id);
    expect(recoveryCase.diagnosis.classification).toBeTruthy();
    expect(recoveryCase.prediction.recoveryProbability).toBeGreaterThan(0);
    expect(recoveryCase.prediction.recoveryProbability).toBeLessThanOrEqual(1);
    expect(recoveryCase.strategy.alternativeActions.length).toBeGreaterThan(0);
    expect(recoveryCase.guardrail.status).toBe('APPROVED');
    expect(recoveryCase.status).toBe('RECOVERY_READY');
  });

  it('routes a high-value case into human approval', () => {
    const strictPolicy: MerchantPolicy = {
      ...INITIAL_TEST_POLICY,
      highValueApprovalThreshold: 1_000,
    };
    const recoveryCase = orchestrateRecoveryCase(payment, customer, strictPolicy);

    expect(recoveryCase.guardrail.status).toBe('HUMAN_APPROVAL_REQUIRED');
    expect(recoveryCase.guardrail.requiresHumanApproval).toBe(true);
    expect(recoveryCase.status).toBe('APPROVAL_REQUIRED');
  });

  it('marks a disallowed strategy as BLOCKED with no execution path', () => {
    const strictPolicy: MerchantPolicy = {
      ...INITIAL_TEST_POLICY,
      blockedActions: ['SEND_PAYMENT_LINK', 'SMART_RETRY_NOW', 'RETRY_AT_OPTIMAL_TIME',
        'SUGGEST_ALTERNATE_PAYMENT_METHOD', 'SEND_PERSONALIZED_REMINDER',
        'OFFER_PLAN_DOWNGRADE', 'ESCALATE_TO_HUMAN'],
    };
    const recoveryCase = orchestrateRecoveryCase(payment, customer, strictPolicy);
    expect(recoveryCase.guardrail.status).toBe('BLOCKED');
  });
});
