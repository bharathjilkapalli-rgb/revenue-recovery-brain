'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import {
  AppEnvironment,
  RecoveryCase,
  Payment,
  Customer,
  MerchantPolicy,
  StrategyPerformanceStat,
  AgentActivityLog,
  RevenueLeakItem,
  CopilotMessage,
  RecoveryAction,
  ExecutionOutput,
  FailureReason,
  PaymentMethod,
  CustomerSegment,
  AuditLogRecord,
  MetricExplainability,
} from '@/types';
import { db } from '@/lib/db/store';
import { createAuditLog } from '@/lib/db/audit';
import { runExecutionAgent } from '@/lib/agents/executionAgent';
import { TEST_REVENUE_LEAKS } from '@/lib/test/demoData';

interface RecoveryContextType {
  environment: AppEnvironment;
  setEnvironment: (env: AppEnvironment) => void;
  cases: RecoveryCase[];
  payments: Payment[];
  customers: Customer[];
  policy: MerchantPolicy;
  strategyStats: StrategyPerformanceStat[];
  agentLogs: AgentActivityLog[];
  revenueLeaks: RevenueLeakItem[];
  copilotMessages: CopilotMessage[];
  auditLogs: AuditLogRecord[];
  activeCase: RecoveryCase | null;
  executingCaseId: string | null;
  recentRecoveredCase: { caseObj: RecoveryCase; execution: ExecutionOutput } | null;
  customerExperienceCase: RecoveryCase | null;
  activeExplainability: MetricExplainability | null;
  isSimulatorOpen: boolean;
  isTourOpen: boolean;
  isLeakWizardOpen: boolean;
  isConnectionModalOpen: boolean;
  isAuditModalOpen: boolean;
  activeLeakId: string | null;
  metrics: {
    revenueAtRisk: number;
    predictedRecoverable: number;
    recoveredRevenue: number;
    recoveryRate: number;
    aiImpactRate: number | null;
    hasEnoughData: boolean;
    totalFailedCount: number;
    investigatedCount: number;
    recoverableCount: number;
    executedCount: number;
    activeCaseCount: number;
    lastCalculatedAt: string;
    isDemoData: boolean;
  };
  openInvestigation: (caseId: string) => void;
  closeInvestigation: () => void;
  executeRecovery: (caseId: string, customStrategy?: RecoveryAction) => Promise<ExecutionOutput>;
  approveHumanReview: (caseId: string) => void;
  bulkExecuteHighProbability: () => void;
  updatePolicy: (newPolicy: Partial<MerchantPolicy>) => void;
  changeStrategy: (caseId: string, action: RecoveryAction) => void;
  addCopilotMessage: (message: Omit<CopilotMessage, 'id' | 'timestamp'>) => void;
  dismissCelebration: () => void;
  fixRevenueLeak: (leakId: string) => void;
  openCustomerExperience: (caseId: string) => void;
  closeCustomerExperience: () => void;
  completeCustomerPayment: (caseId: string) => void;
  openSimulator: () => void;
  closeSimulator: () => void;
  openTour: () => void;
  closeTour: () => void;
  openLeakWizard: (leakId: string) => void;
  closeLeakWizard: () => void;
  openExplainability: (key: MetricExplainability['metricKey']) => void;
  closeExplainability: () => void;
  openConnectionModal: () => void;
  closeConnectionModal: () => void;
  openAuditModal: () => void;
  closeAuditModal: () => void;
  simulateNewPaymentFailure: (params: {
    customerName: string;
    amount: number;
    failureReason: FailureReason;
    paymentMethod: PaymentMethod;
    segment: CustomerSegment;
  }) => RecoveryCase;
  runGoldenDemoScenario: () => Promise<void>;
  refreshStore: () => void;
}

const RecoveryContext = createContext<RecoveryContextType | undefined>(undefined);

export function RecoveryProvider({ children }: { children: React.ReactNode }) {
  const [environment, setEnvironmentState] = useState<AppEnvironment>('TEST');
  const [cases, setCases] = useState<RecoveryCase[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [policy, setPolicy] = useState<MerchantPolicy>(db.getPolicy('TEST'));
  const [strategyStats, setStrategyStats] = useState<StrategyPerformanceStat[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [revenueLeaks, setRevenueLeaks] = useState<RevenueLeakItem[]>(TEST_REVENUE_LEAKS);
  const [activeCaseId, setActiveCaseId] = useState<string | null>(null);
  const [executingCaseId, setExecutingCaseId] = useState<string | null>(null);
  const [recentRecoveredCase, setRecentRecoveredCase] = useState<{ caseObj: RecoveryCase; execution: ExecutionOutput } | null>(null);
  const [customerExpCaseId, setCustomerExpCaseId] = useState<string | null>(null);
  const [activeExplainability, setActiveExplainability] = useState<MetricExplainability | null>(null);
  const [isSimulatorOpen, setIsSimulatorOpen] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [isLeakWizardOpen, setIsLeakWizardOpen] = useState(false);
  const [isConnectionModalOpen, setIsConnectionModalOpen] = useState(false);
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);
  const [activeLeakId, setActiveLeakId] = useState<string | null>(null);
  const [agentLogs, setAgentLogs] = useState<AgentActivityLog[]>([]);

  const [copilotMessages, setCopilotMessages] = useState<CopilotMessage[]>([
    {
      id: 'msg_init',
      sender: 'ai',
      text: '👋 Hello! I am the **Revenue Recovery Brain Copilot**. I analyze live database payment telemetry, diagnose root causes, and propose deterministic recovery actions. What would you like to investigate?',
      timestamp: 'Just now',
      quickActions: [
        { label: 'Why did revenue drop today?', action: 'why_drop' },
        { label: 'How much can we recover?', action: 'how_much' },
        { label: 'What do you recommend?', action: 'recommendations' },
        { label: 'Execute approved plan', action: 'execute_all' },
      ],
    },
  ]);

  // Sync state from Database store
  const refreshStore = useCallback(() => {
    db.setEnvironment(environment);
    setCases([...db.getCases(environment)]);
    setPayments([...db.getPayments(environment)]);
    setCustomers([...db.getCustomers(environment)]);
    setPolicy({ ...db.getPolicy(environment) });
    setStrategyStats([...db.getStrategyPerformance(environment)]);
    setAuditLogs([...db.getAuditLogs(environment)]);
    if (environment === 'LIVE') {
      setRevenueLeaks([]);
    } else {
      setRevenueLeaks(TEST_REVENUE_LEAKS);
    }
  }, [environment]);

  useEffect(() => {
    refreshStore();
  }, [environment, refreshStore]);

  const setEnvironment = useCallback((env: AppEnvironment) => {
    setEnvironmentState(env);
    db.setEnvironment(env);
    db.addAuditLog(
      createAuditLog('ENVIRONMENT_SWITCHED', 'MERCHANT', 'environment', `Switched application environment to ${env} MODE.`, 'MERCHANT_USER'),
      env
    );
  }, []);

  // Compute live metrics dynamically from DB
  const metrics = useMemo(() => {
    return db.getMetrics(environment);
  }, [cases, strategyStats, environment]);

  const activeCase = useMemo(() => {
    if (!activeCaseId) return null;
    return cases.find(c => c.id === activeCaseId || c.paymentId === activeCaseId) || null;
  }, [cases, activeCaseId]);

  const customerExperienceCase = useMemo(() => {
    if (!customerExpCaseId) return null;
    return cases.find(c => c.id === customerExpCaseId || c.paymentId === customerExpCaseId) || null;
  }, [cases, customerExpCaseId]);

  const openInvestigation = useCallback((caseId: string) => setActiveCaseId(caseId), []);
  const closeInvestigation = useCallback(() => setActiveCaseId(null), []);
  const dismissCelebration = useCallback(() => setRecentRecoveredCase(null), []);
  const openCustomerExperience = useCallback((caseId: string) => setCustomerExpCaseId(caseId), []);
  const closeCustomerExperience = useCallback(() => setCustomerExpCaseId(null), []);
  const openSimulator = useCallback(() => setIsSimulatorOpen(true), []);
  const closeSimulator = useCallback(() => setIsSimulatorOpen(false), []);
  const openTour = useCallback(() => setIsTourOpen(true), []);
  const closeTour = useCallback(() => setIsTourOpen(false), []);
  const openConnectionModal = useCallback(() => setIsConnectionModalOpen(true), []);
  const closeConnectionModal = useCallback(() => setIsConnectionModalOpen(false), []);
  const openAuditModal = useCallback(() => setIsAuditModalOpen(true), []);
  const closeAuditModal = useCallback(() => setIsAuditModalOpen(false), []);

  const openExplainability = useCallback((key: MetricExplainability['metricKey']) => {
    setActiveExplainability(db.getMetricExplainability(key, environment));
  }, [environment]);

  const closeExplainability = useCallback(() => {
    setActiveExplainability(null);
  }, []);

  const openLeakWizard = useCallback((leakId: string) => {
    setActiveLeakId(leakId);
    setIsLeakWizardOpen(true);
  }, []);

  const closeLeakWizard = useCallback(() => {
    setIsLeakWizardOpen(false);
    setActiveLeakId(null);
  }, []);

  // Complete Customer Payment from Smartphone Preview
  const completeCustomerPayment = useCallback((caseId: string) => {
    const targetCase = cases.find(c => c.id === caseId || c.paymentId === caseId);
    if (!targetCase) return;

    targetCase.status = 'RECOVERED';
    targetCase.actualRecoveredAmount = targetCase.payment.amount;
    targetCase.updatedAt = new Date().toISOString();

    db.saveCase(targetCase, environment);
    db.recordStrategyOutcome(
      {
        id: `out_${Date.now()}`,
        recoveryCaseId: targetCase.id,
        strategy: targetCase.strategy.recommendedAction,
        customerSegment: targetCase.customer.customerSegment,
        failureType: targetCase.payment.failureReason,
        result: 'SUCCESS',
        recoveredAmount: targetCase.payment.amount,
        recoveryTimeSeconds: 120,
        createdAt: new Date().toISOString(),
      },
      environment
    );

    db.addAuditLog(
      createAuditLog(
        'PAYMENT_CONFIRMED_WEBHOOK',
        'RECOVERY_CASE',
        targetCase.id,
        `Customer authorized payment of ₹${targetCase.payment.amount.toLocaleString('en-IN')}. Case closed as RECOVERED.`,
        'WEBHOOK'
      ),
      environment
    );

    setCustomerExpCaseId(null);
    setRecentRecoveredCase({
      caseObj: targetCase,
      execution: {
        status: 'SUCCESS',
        recoveryChannel: targetCase.customer.preferredPaymentMethod === 'UPI' ? 'UPI_LINK' : 'WHATSAPP',
        messagePreview: `Payment confirmed for ${targetCase.customer.name}`,
        timeElapsedSeconds: 2.14,
        recoveredAmount: targetCase.payment.amount,
        executionTimestamp: new Date().toISOString(),
        steps: targetCase.execution?.steps || [],
      },
    });

    refreshStore();
  }, [cases, environment, refreshStore]);

  // Execute recovery with dynamic execution agent
  const executeRecovery = useCallback(async (caseId: string, customStrategy?: RecoveryAction): Promise<ExecutionOutput> => {
    setExecutingCaseId(caseId);

    const targetCase = cases.find(c => c.id === caseId || c.paymentId === caseId);
    if (!targetCase) {
      setExecutingCaseId(null);
      throw new Error(`Case ${caseId} not found`);
    }

    const currentStrategy = customStrategy 
      ? { ...targetCase.strategy, recommendedAction: customStrategy }
      : targetCase.strategy;

    const executionResult = await runExecutionAgent(
      targetCase.payment,
      targetCase.customer,
      currentStrategy,
      false // Await customer payment link completion
    );

    targetCase.execution = executionResult;
    targetCase.status = 'PENDING_CUSTOMER_ACTION';
    targetCase.updatedAt = new Date().toISOString();

    db.saveCase(targetCase, environment);
    db.addAuditLog(
      createAuditLog(
        'RECOVERY_DISPATCHED',
        'RECOVERY_CASE',
        targetCase.id,
        `Dispatched ${currentStrategy.recommendedAction} link: ${executionResult.paymentLinkUrl}`,
        'AI_AGENT'
      ),
      environment
    );

    setExecutingCaseId(null);
    refreshStore();
    return executionResult;
  }, [cases, environment, refreshStore]);

  const approveHumanReview = useCallback((caseId: string) => {
    const targetCase = cases.find(c => c.id === caseId || c.paymentId === caseId);
    if (!targetCase) return;

    targetCase.guardrail = {
      ...targetCase.guardrail,
      status: 'APPROVED',
      requiresHumanApproval: false,
      reason: 'Approved explicitly by Merchant Admin override.',
    };
    targetCase.status = 'RECOVERY_READY';
    targetCase.updatedAt = new Date().toISOString();

    db.saveCase(targetCase, environment);
    db.addAuditLog(
      createAuditLog(
        'CASE_APPROVED_MANUALLY',
        'RECOVERY_CASE',
        targetCase.id,
        `Merchant Admin approved high-value recovery for ${targetCase.customer.name} (₹${targetCase.payment.amount}).`,
        'MERCHANT_USER'
      ),
      environment
    );

    refreshStore();
  }, [cases, environment, refreshStore]);

  const bulkExecuteHighProbability = useCallback(() => {
    const eligible = cases.filter(c => c.status === 'RECOVERY_READY' && c.prediction.recoveryProbability >= 0.75);

    eligible.forEach(async (c) => {
      const exec = await runExecutionAgent(c.payment, c.customer, c.strategy, false);
      c.execution = exec;
      c.status = 'PENDING_CUSTOMER_ACTION';
      c.updatedAt = new Date().toISOString();
      db.saveCase(c, environment);
    });

    db.addAuditLog(
      createAuditLog(
        'BULK_RECOVERY_DISPATCHED',
        'RECOVERY_CASE',
        'batch_queue',
        `Dispatched automated recovery workflows for ${eligible.length} eligible cases.`,
        'AI_AGENT'
      ),
      environment
    );

    refreshStore();
  }, [cases, environment, refreshStore]);

  const updatePolicy = useCallback((newPolicyFields: Partial<MerchantPolicy>) => {
    const updated = db.updatePolicy(newPolicyFields, environment);
    setPolicy(updated);
    refreshStore();
  }, [environment, refreshStore]);

  const changeStrategy = useCallback((caseId: string, action: RecoveryAction) => {
    const targetCase = cases.find(c => c.id === caseId || c.paymentId === caseId);
    if (!targetCase) return;

    const alt = targetCase.strategy.alternativeActions.find(a => a.action === action);
    targetCase.strategy = {
      ...targetCase.strategy,
      recommendedAction: action,
      recoveryProbability: alt?.recoveryProbability || targetCase.strategy.recoveryProbability,
      expectedRecoveryValue: alt?.expectedValue || targetCase.strategy.expectedRecoveryValue,
      confidence: alt?.confidence || targetCase.strategy.confidence,
      reasoning: alt?.reasoning || targetCase.strategy.reasoning,
    };
    targetCase.updatedAt = new Date().toISOString();

    db.saveCase(targetCase, environment);
    refreshStore();
  }, [cases, environment, refreshStore]);

  const addCopilotMessage = useCallback((message: Omit<CopilotMessage, 'id' | 'timestamp'>) => {
    const newMsg: CopilotMessage = {
      ...message,
      id: `msg_${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setCopilotMessages(prev => [...prev, newMsg]);
  }, []);

  const fixRevenueLeak = useCallback((leakId: string) => {
    const leak = revenueLeaks.find(l => l.id === leakId);
    if (!leak) return;

    setRevenueLeaks(prev => prev.filter(l => l.id !== leakId));
    db.addAuditLog(
      createAuditLog(
        'SYSTEMIC_LEAK_MITIGATED',
        'RECOVERY_CASE',
        leak.id,
        `Mitigated leak "${leak.title}" affecting ${leak.affectedCustomersCount} accounts.`,
        'MERCHANT_USER'
      ),
      environment
    );
  }, [revenueLeaks, environment]);

  const simulateNewPaymentFailure = useCallback((params: {
    customerName: string;
    amount: number;
    failureReason: FailureReason;
    paymentMethod: PaymentMethod;
    segment: CustomerSegment;
  }): RecoveryCase => {
    const newCustId = `cust_test_${Date.now().toString().slice(-4)}`;
    const newPayId = `pay_test_${Math.floor(10000 + Math.random() * 89999)}`;

    const newCustomer: Customer = {
      id: newCustId,
      externalCustomerId: newCustId,
      name: params.customerName,
      email: `${params.customerName.toLowerCase().replace(/[^a-z0-9]/g, '')}@example.com`,
      phone: '+91 9800112233',
      lifetimeValue: params.amount * 12,
      subscriptionAgeMonths: params.segment === 'Loyal Customer' ? 14 : 3,
      preferredPaymentMethod: params.paymentMethod,
      preferredPaymentWindow: '19:00-22:00',
      churnScore: params.segment === 'At-Risk Customer' ? 0.72 : 0.15,
      customerSegment: params.segment,
      successRate: params.segment === 'At-Risk Customer' ? 0.68 : 0.94,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const newPayment: Payment = {
      id: newPayId,
      externalPaymentId: newPayId,
      customerId: newCustId,
      customerName: params.customerName,
      amount: params.amount,
      currency: 'INR',
      status: 'failed',
      method: params.paymentMethod,
      failureReason: params.failureReason,
      failureCode: `ERR_${params.failureReason.toUpperCase().replace(/\s+/g, '_')}`,
      retryCount: 1,
      subscriptionId: `sub_sim_${Math.floor(1000 + Math.random() * 9000)}`,
      planName: 'Enterprise SaaS Annual',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    db.saveCustomer(newCustomer, environment);
    db.savePayment(newPayment, environment);

    const { orchestrateRecoveryCase } = require('@/lib/agents/orchestrator');
    const newCase: RecoveryCase = orchestrateRecoveryCase(newPayment, newCustomer, db.getPolicy(environment));
    newCase.isDemoCase = environment === 'TEST';
    db.saveCase(newCase, environment);

    db.addAuditLog(
      createAuditLog(
        'PAYMENT_FAILURE_DETECTED',
        'PAYMENT',
        newPayment.id,
        `Payment failure intercepted for ${params.customerName} (₹${params.amount}, ${params.failureReason}). Case ${newCase.id} queued for recovery.`,
        'AI_AGENT'
      ),
      environment
    );

    refreshStore();
    return newCase;
  }, [environment, refreshStore]);

  // Golden Demo Scenario: Rahul S. ₹4,999 deterministic flow
  const runGoldenDemoScenario = useCallback(async () => {
    setEnvironment('TEST');
    const rahul = db.getCaseById('case_pay_test_9820', 'TEST') || db.getCases('TEST')[0];
    if (rahul) {
      setActiveCaseId(rahul.id);
    }
  }, [setEnvironment]);

  return (
    <RecoveryContext.Provider
      value={{
        environment,
        setEnvironment,
        cases,
        payments,
        customers,
        policy,
        strategyStats,
        agentLogs,
        revenueLeaks,
        copilotMessages,
        auditLogs,
        activeCase,
        executingCaseId,
        recentRecoveredCase,
        customerExperienceCase,
        activeExplainability,
        isSimulatorOpen,
        isTourOpen,
        isLeakWizardOpen,
        isConnectionModalOpen,
        isAuditModalOpen,
        activeLeakId,
        metrics,
        openInvestigation,
        closeInvestigation,
        executeRecovery,
        approveHumanReview,
        bulkExecuteHighProbability,
        updatePolicy,
        changeStrategy,
        addCopilotMessage,
        dismissCelebration,
        fixRevenueLeak,
        openCustomerExperience,
        closeCustomerExperience,
        completeCustomerPayment,
        openSimulator,
        closeSimulator,
        openTour,
        closeTour,
        openLeakWizard,
        closeLeakWizard,
        openExplainability,
        closeExplainability,
        openConnectionModal,
        closeConnectionModal,
        openAuditModal,
        closeAuditModal,
        simulateNewPaymentFailure,
        runGoldenDemoScenario,
        refreshStore,
      }}
    >
      {children}
    </RecoveryContext.Provider>
  );
}

export function useRecovery() {
  const context = useContext(RecoveryContext);
  if (!context) {
    throw new Error('useRecovery must be used within a RecoveryProvider');
  }
  return context;
}
