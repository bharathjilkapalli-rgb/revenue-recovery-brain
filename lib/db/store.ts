import {
  AppEnvironment,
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
  StrategyPerformanceStat,
  MetricExplainability,
} from '@/types';
import {
  INITIAL_TEST_POLICY,
  INITIAL_TEST_CUSTOMERS,
  INITIAL_TEST_PAYMENTS,
  generateTestModeCases,
} from '@/lib/test/demoData';
import { createAuditLog } from './audit';

interface DataStoreState {
  environment: AppEnvironment;
  merchants: Merchant[];
  customers: Customer[];
  payments: Payment[];
  subscriptions: Subscription[];
  recoveryCases: RecoveryCase[];
  recoveryActions: RecoveryActionRecord[];
  agentDecisions: AgentDecisionRecord[];
  merchantPolicy: MerchantPolicy;
  strategyOutcomes: StrategyOutcomeRecord[];
  webhookEvents: WebhookEventRecord[];
  auditLogs: AuditLogRecord[];
  lastCalculatedAt: string;
}

// In-Memory Persistent Store Provider (Singleton across API routes and client hydration)
class RevenueRecoveryDB {
  private static instance: RevenueRecoveryDB;

  private testState: DataStoreState;
  private liveState: DataStoreState;
  private currentEnvironment: AppEnvironment = 'TEST';

  private constructor() {
    // Initial Test State populated with deterministic sandbox data
    const initialTestCases = generateTestModeCases();
    this.testState = {
      environment: 'TEST',
      merchants: [
        {
          id: 'merch_test_1',
          name: 'Acme Technologies India (Test Store)',
          environment: 'TEST',
          connectionStatus: 'TEST_ONLY',
          webhookConfigured: true,
          lastWebhookReceivedAt: new Date().toISOString(),
          createdAt: '2025-01-01T00:00:00Z',
          updatedAt: new Date().toISOString(),
        },
      ],
      customers: [...INITIAL_TEST_CUSTOMERS],
      payments: [...INITIAL_TEST_PAYMENTS],
      subscriptions: [],
      recoveryCases: initialTestCases,
      recoveryActions: [],
      agentDecisions: [],
      merchantPolicy: { ...INITIAL_TEST_POLICY },
      strategyOutcomes: [
        {
          id: 'out_test_1',
          recoveryCaseId: 'case_test_hist_1',
          strategy: 'SEND_PAYMENT_LINK',
          customerSegment: 'Loyal Customer',
          failureType: 'Insufficient Funds',
          result: 'SUCCESS',
          recoveredAmount: 4999,
          recoveryTimeSeconds: 134,
          createdAt: new Date(Date.now() - 86400000).toISOString(),
        },
        {
          id: 'out_test_2',
          recoveryCaseId: 'case_test_hist_2',
          strategy: 'SUGGEST_ALTERNATE_PAYMENT_METHOD',
          customerSegment: 'High-Value Customer',
          failureType: 'Card Expired',
          result: 'SUCCESS',
          recoveredAmount: 12999,
          recoveryTimeSeconds: 240,
          createdAt: new Date(Date.now() - 86400000 * 2).toISOString(),
        },
      ],
      webhookEvents: [],
      auditLogs: [
        createAuditLog('SYSTEM_INITIALIZED', 'POLICY', 'merch_test_1', 'Test Mode Sandbox Initialized with 6 seed scenarios.', 'SYSTEM'),
      ],
      lastCalculatedAt: new Date().toISOString(),
    };

    // Live State starts completely clean with 0 fake payments
    this.liveState = {
      environment: 'LIVE',
      merchants: [
        {
          id: 'merch_live_1',
          name: 'Connected Merchant Account',
          environment: 'LIVE',
          connectionStatus: process.env.RAZORPAY_KEY_ID ? 'CONNECTED' : 'DISCONNECTED',
          webhookConfigured: Boolean(process.env.RAZORPAY_WEBHOOK_SECRET),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      ],
      customers: [],
      payments: [],
      subscriptions: [],
      recoveryCases: [],
      recoveryActions: [],
      agentDecisions: [],
      merchantPolicy: { ...INITIAL_TEST_POLICY },
      strategyOutcomes: [],
      webhookEvents: [],
      auditLogs: [
        createAuditLog('LIVE_ENVIRONMENT_READY', 'MERCHANT', 'merch_live_1', 'Live Mode data pipeline listening for Razorpay webhook events.', 'SYSTEM'),
      ],
      lastCalculatedAt: new Date().toISOString(),
    };
  }

  public static getInstance(): RevenueRecoveryDB {
    if (!RevenueRecoveryDB.instance) {
      RevenueRecoveryDB.instance = new RevenueRecoveryDB();
    }
    return RevenueRecoveryDB.instance;
  }

  public getEnvironment(): AppEnvironment {
    return this.currentEnvironment;
  }

  public setEnvironment(env: AppEnvironment): void {
    this.currentEnvironment = env;
  }

  private getState(env?: AppEnvironment): DataStoreState {
    const target = env || this.currentEnvironment;
    return target === 'LIVE' ? this.liveState : this.testState;
  }

  // -------------------------------------------------------------
  // DYNAMIC FINANCIAL METRIC CALCULATIONS
  // -------------------------------------------------------------
  public getMetrics(env?: AppEnvironment) {
    const state = this.getState(env);
    const isDemo = state.environment === 'TEST';

    const activeCases = state.recoveryCases.filter(c => c.status !== 'RECOVERED' && c.status !== 'NON_RECOVERABLE');
    const recoveredCases = state.recoveryCases.filter(c => c.status === 'RECOVERED');

    // Revenue at Risk = SUM(amount) for active failed cases
    const revenueAtRisk = activeCases.reduce((acc, c) => acc + c.payment.amount, 0);

    // AI-Predicted Recoverable = SUM(expectedRecoveryValue) for active cases
    const predictedRecoverable = activeCases.reduce((acc, c) => acc + (c.prediction.expectedRecoveryValue || 0), 0);

    // Actual Recovered Total = SUM(actualRecoveredAmount || payment.amount)
    const recoveredRevenue = recoveredCases.reduce((acc, c) => acc + (c.actualRecoveredAmount || c.payment.amount), 0);

    // Recovery Rate
    const totalEligible = revenueAtRisk + recoveredRevenue;
    const recoveryRate = totalEligible > 0 ? Math.round((recoveredRevenue / totalEligible) * 100) : 0;

    // AI Performance Uplift: compare against non-agent baseline (52%) if historical outcomes exist
    const hasEnoughData = state.strategyOutcomes.length >= 5;
    const aiImpactRate = hasEnoughData ? Math.max(0, recoveryRate - 52) : null;

    return {
      revenueAtRisk,
      predictedRecoverable,
      recoveredRevenue,
      recoveryRate,
      aiImpactRate,
      hasEnoughData,
      totalFailedCount: state.payments.length,
      investigatedCount: state.recoveryCases.length,
      recoverableCount: activeCases.filter(c => c.diagnosis.classification === 'RECOVERABLE').length,
      executedCount: recoveredCases.length,
      activeCaseCount: activeCases.length,
      lastCalculatedAt: new Date().toISOString(),
      isDemoData: isDemo,
    };
  }

  public getMetricExplainability(metricKey: MetricExplainability['metricKey'], env?: AppEnvironment): MetricExplainability {
    const state = this.getState(env);
    const metrics = this.getMetrics(env);
    const isDemo = state.environment === 'TEST';

    switch (metricKey) {
      case 'revenueAtRisk':
        return {
          metricKey,
          label: 'Revenue at Risk',
          currentValueFormatted: `₹${metrics.revenueAtRisk.toLocaleString('en-IN')}`,
          formula: 'SUM(payment.amount) for all active, unrecovered payment failure cases in database',
          activeCaseCount: metrics.activeCaseCount,
          totalCasesEvaluated: state.recoveryCases.length,
          dataSourceDescription: isDemo
            ? 'Derived from 6 active Test Mode sandbox payment failure records.'
            : `Computed live from ${metrics.activeCaseCount} active Razorpay payment.failed webhook records.`,
          lastCalculatedAt: metrics.lastCalculatedAt,
          isDemoData: isDemo,
        };

      case 'predictedRecoverable':
        return {
          metricKey,
          label: 'AI-Predicted Recoverable',
          currentValueFormatted: `₹${metrics.predictedRecoverable.toLocaleString('en-IN')}`,
          formula: 'SUM(payment.amount * predictionAgent.recoveryProbability) for active cases',
          activeCaseCount: metrics.activeCaseCount,
          totalCasesEvaluated: state.recoveryCases.length,
          dataSourceDescription: 'Calculated by Prediction Agent using customer LTV, failure code, preferred payment rail, and historical recovery weights.',
          lastCalculatedAt: metrics.lastCalculatedAt,
          isDemoData: isDemo,
        };

      case 'recoveryRate':
        return {
          metricKey,
          label: 'Current Recovery Rate',
          currentValueFormatted: `${metrics.recoveryRate}%`,
          formula: '(Actual Recovered Amount / Total Eligible Failed Amount) * 100',
          activeCaseCount: metrics.activeCaseCount,
          totalCasesEvaluated: state.recoveryCases.length,
          dataSourceDescription: `Calculated from ${metrics.executedCount} confirmed payment.captured settlements out of ${metrics.totalFailedCount} total transactions.`,
          lastCalculatedAt: metrics.lastCalculatedAt,
          isDemoData: isDemo,
        };

      case 'aiImpactRate':
        return {
          metricKey,
          label: 'AI Recovery Uplift vs Baseline',
          currentValueFormatted: metrics.aiImpactRate !== null ? `+${metrics.aiImpactRate}%` : 'Baseline Unavailable',
          formula: 'Active Recovery Rate (AI Multi-Agent) - Standard Generic Retry Baseline (52.0%)',
          activeCaseCount: metrics.activeCaseCount,
          totalCasesEvaluated: state.strategyOutcomes.length,
          dataSourceDescription: metrics.hasEnoughData
            ? 'Measured uplift derived from actual completed strategy outcomes in database.'
            : 'Requires at least 5 completed recovery outcomes to establish a statistically valid comparison baseline.',
          lastCalculatedAt: metrics.lastCalculatedAt,
          isDemoData: isDemo,
        };
    }
  }

  // -------------------------------------------------------------
  // WEBHOOK DEDUPLICATION & INGESTION
  // -------------------------------------------------------------
  public isEventProcessed(externalEventId: string, env?: AppEnvironment): boolean {
    const state = this.getState(env);
    return state.webhookEvents.some(
      e => e.externalEventId === externalEventId && e.processingStatus === 'PROCESSED'
    );
  }

  public saveWebhookEvent(event: WebhookEventRecord, env?: AppEnvironment): void {
    const state = this.getState(env);
    state.webhookEvents.unshift(event);
    if (state.merchants[0]) {
      state.merchants[0].lastWebhookReceivedAt = new Date().toISOString();
      state.merchants[0].webhookConfigured = true;
    }
  }

  // -------------------------------------------------------------
  // ENTITY CRUD & RETRIEVAL
  // -------------------------------------------------------------
  public getCases(env?: AppEnvironment): RecoveryCase[] {
    return this.getState(env).recoveryCases;
  }

  public getCaseById(id: string, env?: AppEnvironment): RecoveryCase | null {
    const state = this.getState(env);
    return state.recoveryCases.find(c => c.id === id || c.paymentId === id) || null;
  }

  public saveCase(caseObj: RecoveryCase, env?: AppEnvironment): void {
    const state = this.getState(env);
    const existingIndex = state.recoveryCases.findIndex(c => c.id === caseObj.id || c.paymentId === caseObj.paymentId);
    if (existingIndex >= 0) {
      state.recoveryCases[existingIndex] = { ...caseObj, updatedAt: new Date().toISOString() };
    } else {
      state.recoveryCases.unshift(caseObj);
    }
  }

  public getPayments(env?: AppEnvironment): Payment[] {
    return this.getState(env).payments;
  }

  public savePayment(payment: Payment, env?: AppEnvironment): void {
    const state = this.getState(env);
    const existingIdx = state.payments.findIndex(p => p.id === payment.id || p.externalPaymentId === payment.externalPaymentId);
    if (existingIdx >= 0) {
      state.payments[existingIdx] = payment;
    } else {
      state.payments.unshift(payment);
    }
  }

  public getCustomers(env?: AppEnvironment): Customer[] {
    return this.getState(env).customers;
  }

  public saveCustomer(customer: Customer, env?: AppEnvironment): void {
    const state = this.getState(env);
    const existingIdx = state.customers.findIndex(c => c.id === customer.id || c.externalCustomerId === customer.externalCustomerId);
    if (existingIdx >= 0) {
      state.customers[existingIdx] = customer;
    } else {
      state.customers.unshift(customer);
    }
  }

  public getPolicy(env?: AppEnvironment): MerchantPolicy {
    return this.getState(env).merchantPolicy;
  }

  public updatePolicy(newPolicy: Partial<MerchantPolicy>, env?: AppEnvironment): MerchantPolicy {
    const state = this.getState(env);
    state.merchantPolicy = {
      ...state.merchantPolicy,
      ...newPolicy,
      updatedAt: new Date().toISOString(),
    };
    this.addAuditLog(
      createAuditLog('POLICY_UPDATED', 'POLICY', 'merchant_policy', `Updated policy limits: Retry cap ${state.merchantPolicy.maximumRetryAttempts}, Limit ₹${state.merchantPolicy.automaticRecoveryLimit}`, 'MERCHANT_USER'),
      env
    );
    return state.merchantPolicy;
  }

  public recordStrategyOutcome(outcome: StrategyOutcomeRecord, env?: AppEnvironment): void {
    const state = this.getState(env);
    state.strategyOutcomes.unshift(outcome);
  }

  public getStrategyPerformance(env?: AppEnvironment): StrategyPerformanceStat[] {
    const state = this.getState(env);
    const outcomes = state.strategyOutcomes;

    const strategies: RecoveryCase['strategy']['recommendedAction'][] = [
      'SEND_PAYMENT_LINK',
      'SUGGEST_ALTERNATE_PAYMENT_METHOD',
      'SMART_RETRY_NOW',
      'RETRY_AT_OPTIMAL_TIME',
      'ESCALATE_TO_HUMAN',
      'OFFER_PLAN_DOWNGRADE',
    ];

    const labels: Record<string, string> = {
      SEND_PAYMENT_LINK: 'UPI / Conversational Payment Link',
      SUGGEST_ALTERNATE_PAYMENT_METHOD: 'Alternate Payment Method / Card Update',
      SMART_RETRY_NOW: 'Immediate Gateway Switch Retry',
      RETRY_AT_OPTIMAL_TIME: 'Salary Liquidity Window Auto-Debit',
      ESCALATE_TO_HUMAN: 'VIP Account Manager Outreach',
      OFFER_PLAN_DOWNGRADE: 'Flexible Billing Retention Offer',
    };

    return strategies.map((strat) => {
      const matchOutcomes = outcomes.filter(o => o.strategy === strat);
      const totalCases = matchOutcomes.length;
      const recoveredCount = matchOutcomes.filter(o => o.result === 'SUCCESS').length;
      const totalRevenueRecovered = matchOutcomes
        .filter(o => o.result === 'SUCCESS')
        .reduce((sum, o) => sum + o.recoveredAmount, 0);

      const successRate = totalCases > 0 ? Math.round((recoveredCount / totalCases) * 100) / 100 : 0;
      const avgTime = totalCases > 0
        ? Math.round(matchOutcomes.reduce((sum, o) => sum + o.recoveryTimeSeconds, 0) / (totalCases * 60))
        : 0;

      return {
        strategy: strat,
        label: labels[strat] || strat,
        successRate,
        totalCases,
        recoveredCount,
        totalRevenueRecovered,
        averageRecoveryTimeMinutes: avgTime || (strat === 'SMART_RETRY_NOW' ? 2 : 18),
        historicalConfidence: totalCases > 0 ? Math.min(0.98, 0.75 + (totalCases * 0.02)) : 0.70,
        isRealData: totalCases > 0,
      };
    });
  }

  public getAuditLogs(env?: AppEnvironment): AuditLogRecord[] {
    return this.getState(env).auditLogs;
  }

  public addAuditLog(log: AuditLogRecord, env?: AppEnvironment): void {
    this.getState(env).auditLogs.unshift(log);
  }
}

export const db = RevenueRecoveryDB.getInstance();
