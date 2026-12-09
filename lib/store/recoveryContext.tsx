'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  AppEnvironment,
  AuditLogRecord,
  Customer,
  CustomerSegment,
  ExecutionOutput,
  FailureReason,
  MerchantPolicy,
  MetricExplainability,
  Payment,
  PaymentMethod,
  RecoveryAction,
  RecoveryCase,
  RevenueLeakItem,
  StrategyPerformanceStat,
  CopilotMessage,
} from '@/types';
import { TEST_REVENUE_LEAKS } from '@/lib/test/revenueLeaks';

/**
 * Client-side store.
 *
 * This used to import `lib/db/store` directly, which meant the browser ran its
 * own copy of the "database" that could never see server-side writes (webhooks,
 * other tabs, other users). It is now a thin API client: every read goes
 * through `/api/bootstrap` and every write through a mutation endpoint, so the
 * server is the single source of truth.
 */

/** Fields the client reads out of mutation responses. */
interface PostResponse {
  policy?: MerchantPolicy;
  case?: RecoveryCase;
  execution?: ExecutionOutput;
  [key: string]: unknown;
}

export interface SessionInfo {
  userId: string;
  userName: string;
  userEmail: string;
  organizationId: string;
  organizationName: string;
  role: 'owner' | 'admin' | 'analyst' | 'viewer';
}

export interface WorkspaceMetrics {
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
}

type ExplainabilityMap = Record<
  MetricExplainability['metricKey'],
  MetricExplainability
>;

const EMPTY_METRICS: WorkspaceMetrics = {
  revenueAtRisk: 0,
  predictedRecoverable: 0,
  recoveredRevenue: 0,
  recoveryRate: 0,
  aiImpactRate: null,
  hasEnoughData: false,
  totalFailedCount: 0,
  investigatedCount: 0,
  recoverableCount: 0,
  executedCount: 0,
  activeCaseCount: 0,
  lastCalculatedAt: new Date().toISOString(),
  isDemoData: true,
};

/** Used only until the server returns the stored policy. */
const FALLBACK_POLICY: MerchantPolicy = {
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
  ],
  blockedActions: [],
  requireApprovalForHighRisk: true,
  updatedAt: new Date().toISOString(),
};

interface RecoveryContextType {
  session: SessionInfo | null;
  signOut: () => Promise<void>;
  isLoading: boolean;
  loadError: string | null;

  environment: AppEnvironment;
  setEnvironment: (env: AppEnvironment) => void;
  cases: RecoveryCase[];
  payments: Payment[];
  customers: Customer[];
  policy: MerchantPolicy;
  strategyStats: StrategyPerformanceStat[];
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
  metrics: WorkspaceMetrics;

  openInvestigation: (caseId: string) => void;
  closeInvestigation: () => void;
  executeRecovery: (caseId: string, customStrategy?: RecoveryAction) => Promise<ExecutionOutput>;
  approveHumanReview: (caseId: string) => Promise<void>;
  bulkExecuteHighProbability: () => Promise<void>;
  updatePolicy: (newPolicy: Partial<MerchantPolicy>) => Promise<void>;
  changeStrategy: (caseId: string, action: RecoveryAction) => Promise<void>;
  addCopilotMessage: (message: Omit<CopilotMessage, 'id' | 'timestamp'>) => void;
  dismissCelebration: () => void;
  fixRevenueLeak: (leakId: string) => void;
  openCustomerExperience: (caseId: string) => void;
  closeCustomerExperience: () => void;
  completeCustomerPayment: (caseId: string) => Promise<void>;
  openSimulator: () => void;
  closeSimulator: () => void;
  openTour: () => void;
  closeTour: () => void;
  openLeakWizard: (leakId: string) => void;
  closeLeakWizard: () => void;
  openExplainability: (key: MetricExplainability['metricKey']) => Promise<void>;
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
  }) => Promise<RecoveryCase>;
  runGoldenDemoScenario: () => Promise<void>;
  refreshStore: () => Promise<void>;
}

const RecoveryContext = createContext<RecoveryContextType | undefined>(undefined);

const GOLDEN_DEMO_CASE_ID = 'case_pay_test_9820';

export function RecoveryProvider({ children }: { children: React.ReactNode }) {
  const [environment, setEnvironmentState] = useState<AppEnvironment>('TEST');
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [loadedEnvironment, setLoadedEnvironment] = useState<AppEnvironment | null>(null);
  const [pendingCaseId, setPendingCaseId] = useState<string | null>(null);

  const [cases, setCases] = useState<RecoveryCase[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [policy, setPolicy] = useState<MerchantPolicy>(FALLBACK_POLICY);
  const [strategyStats, setStrategyStats] = useState<StrategyPerformanceStat[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [metrics, setMetrics] = useState<WorkspaceMetrics>(EMPTY_METRICS);
  const [explainabilityMap, setExplainabilityMap] = useState<ExplainabilityMap | null>(null);
  const [revenueLeaks, setRevenueLeaks] = useState<RevenueLeakItem[]>(TEST_REVENUE_LEAKS);

  const [activeCaseId, setActiveCaseId] = useState<string | null>(null);
  const [executingCaseId, setExecutingCaseId] = useState<string | null>(null);
  const [recentRecoveredCase, setRecentRecoveredCase] = useState<{
    caseObj: RecoveryCase;
    execution: ExecutionOutput;
  } | null>(null);
  const [customerExpCaseId, setCustomerExpCaseId] = useState<string | null>(null);
  const [activeExplainability, setActiveExplainability] =
    useState<MetricExplainability | null>(null);

  const [isSimulatorOpen, setIsSimulatorOpen] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [isLeakWizardOpen, setIsLeakWizardOpen] = useState(false);
  const [isConnectionModalOpen, setIsConnectionModalOpen] = useState(false);
  const [isAuditModalOpen, setIsAuditModalOpen] = useState(false);
  const [activeLeakId, setActiveLeakId] = useState<string | null>(null);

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

  // -------------------------------------------------------------------------
  // Reads
  // -------------------------------------------------------------------------

  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/me')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (cancelled || !data) return;
        setSession({
          userId: data.user.id,
          userName: data.user.name,
          userEmail: data.user.email,
          organizationId: data.organization.id,
          organizationName: data.organization.name,
          role: data.role,
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const refreshStore = useCallback(async () => {
    try {
      const res = await fetch(`/api/bootstrap?env=${environment}`, { cache: 'no-store' });

      if (res.status === 401) {
                // Full reload intentionally wipes all client state on session expiry.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.href = '/login';
        return;
      }
      if (!res.ok) throw new Error(`Could not load workspace data (${res.status}).`);

      const data = await res.json();
      setCases(data.cases ?? []);
      setPayments(data.payments ?? []);
      setCustomers(data.customers ?? []);
      setPolicy(data.policy ?? FALLBACK_POLICY);
      setStrategyStats(data.strategyStats ?? []);
      setAuditLogs(data.auditLogs ?? []);
      setMetrics(data.metrics ?? EMPTY_METRICS);
      setExplainabilityMap(data.explainability ?? null);
      setRevenueLeaks(environment === 'LIVE' ? [] : TEST_REVENUE_LEAKS);
      setLoadedEnvironment(environment);
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to load workspace data.');
    } finally {
      setIsLoading(false);
    }
  }, [environment]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- mount-time fetch of workspace data is intentional
    refreshStore();
  }, [refreshStore]);

  // -------------------------------------------------------------------------
  // Mutations — every one of these hits the server, then re-reads the truth
  // -------------------------------------------------------------------------

  const post = useCallback(
    async (path: string, body?: unknown): Promise<PostResponse> => {
      const separator = path.includes('?') ? '&' : '?';
      const res = await fetch(`${path}${separator}env=${environment}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body ?? {}),
      });

      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
                // Full reload intentionally wipes all client state on session expiry.
        // eslint-disable-next-line @next/next/no-location-assign-relative-destination
        window.location.href = '/login';
        throw new Error('Authentication required.');
      }
      if (!res.ok) throw new Error(data.error || 'Request failed.');
      return data;
    },
    [environment]
  );

  const executeRecovery = useCallback(
    async (caseId: string, customStrategy?: RecoveryAction): Promise<ExecutionOutput> => {
      setExecutingCaseId(caseId);
      try {
        const data = await post(`/api/recovery/${encodeURIComponent(caseId)}/execute`, {
          strategy: customStrategy,
        });
        await refreshStore();
        return data.execution as ExecutionOutput;
      } finally {
        setExecutingCaseId(null);
      }
    },
    [post, refreshStore]
  );

  const approveHumanReview = useCallback(
    async (caseId: string) => {
      await post(`/api/recovery/${encodeURIComponent(caseId)}/approve`);
      await refreshStore();
    },
    [post, refreshStore]
  );

  const bulkExecuteHighProbability = useCallback(async () => {
    await post('/api/cases/bulk-execute');
    await refreshStore();
  }, [post, refreshStore]);

  const updatePolicy = useCallback(
    async (newPolicyFields: Partial<MerchantPolicy>) => {
      const data = await post('/api/policy', newPolicyFields);
      if (data?.policy) setPolicy(data.policy);
      await refreshStore();
    },
    [post, refreshStore]
  );

  const changeStrategy = useCallback(
    async (caseId: string, action: RecoveryAction) => {
      await post(`/api/cases/${encodeURIComponent(caseId)}/strategy`, { action });
      await refreshStore();
    },
    [post, refreshStore]
  );

  const completeCustomerPayment = useCallback(
    async (caseId: string) => {
      const data = await post(`/api/cases/${encodeURIComponent(caseId)}/settle`);
      const targetCase = data.case as RecoveryCase | undefined;

      setCustomerExpCaseId(null);
      if (targetCase) {
        setRecentRecoveredCase({
          caseObj: targetCase,
          execution: {
            status: 'SUCCESS',
            recoveryChannel:
              targetCase.customer.preferredPaymentMethod === 'UPI' ? 'UPI_LINK' : 'WHATSAPP',
            messagePreview: `Payment confirmed for ${targetCase.customer.name}`,
            timeElapsedSeconds: 2.14,
            recoveredAmount: targetCase.payment.amount,
            executionTimestamp: new Date().toISOString(),
            steps: targetCase.execution?.steps || [],
          },
        });
      }
      await refreshStore();
    },
    [post, refreshStore]
  );

  const simulateNewPaymentFailure = useCallback(
    async (params: {
      customerName: string;
      amount: number;
      failureReason: FailureReason;
      paymentMethod: PaymentMethod;
      segment: CustomerSegment;
    }): Promise<RecoveryCase> => {
      const data = await post('/api/test/simulate-event', params);
      await refreshStore();
      return data.case as RecoveryCase;
    },
    [post, refreshStore]
  );

  // -------------------------------------------------------------------------
  // Demo audit entry (best effort — never blocks the UI)
  // -------------------------------------------------------------------------

  const recordOperatorAudit = useCallback(
    (entry: {
      action: string;
      resourceType: AuditLogRecord['resourceType'];
      resourceId: string;
      details: string;
    }) => {
      fetch(`/api/audit?env=${environment}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(entry),
      }).catch(() => {});
    },
    [environment]
  );

  const fixRevenueLeak = useCallback(
    (leakId: string) => {
      const leak = revenueLeaks.find((l) => l.id === leakId);
      if (!leak) return;

      setRevenueLeaks((prev) => prev.filter((l) => l.id !== leakId));
      recordOperatorAudit({
        action: 'SYSTEMIC_LEAK_MITIGATED',
        resourceType: 'RECOVERY_CASE',
        resourceId: leak.id,
        details: `Mitigated leak "${leak.title}" affecting ${leak.affectedCustomersCount} accounts.`,
      });
    },
    [revenueLeaks, recordOperatorAudit]
  );

  // -------------------------------------------------------------------------
  // Derived state
  // -------------------------------------------------------------------------

  const activeCase = useMemo(
    () => (activeCaseId ? cases.find((c) => c.id === activeCaseId || c.paymentId === activeCaseId) ?? null : null),
    [cases, activeCaseId]
  );

  const customerExperienceCase = useMemo(
    () =>
      customerExpCaseId
        ? cases.find((c) => c.id === customerExpCaseId || c.paymentId === customerExpCaseId) ?? null
        : null,
    [cases, customerExpCaseId]
  );

  // Resolves the golden-path demo case once TEST data has landed.
  /* eslint-disable react-hooks/set-state-in-effect -- selecting the queued case when server data arrives is intentional */
  useEffect(() => {
    if (!pendingCaseId || loadedEnvironment !== 'TEST') return;
    const target =
      cases.find((c) => c.id === pendingCaseId || c.paymentId === pendingCaseId) ??
      cases.find((c) => c.isDemoCase) ??
      cases[0];
    if (target) {
      setActiveCaseId(target.id);
      setPendingCaseId(null);
    }
  }, [pendingCaseId, cases, loadedEnvironment]);
  /* eslint-enable react-hooks/set-state-in-effect */

  const signOut = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Session cookie is cleared client-side by the redirect either way.
    }
        // Full reload intentionally wipes all client state on sign-out.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.href = '/login';
  }, []);

  const setEnvironment = useCallback(
    (env: AppEnvironment) => {
      if (env === environment) return;
      setEnvironmentState(env);
      recordOperatorAudit({
        action: 'ENVIRONMENT_SWITCHED',
        resourceType: 'MERCHANT',
        resourceId: 'environment',
        details: `Switched application environment to ${env} MODE.`,
      });
    },
    [environment, recordOperatorAudit]
  );

  // -------------------------------------------------------------------------
  // Modal / UI state
  // -------------------------------------------------------------------------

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
  const closeExplainability = useCallback(() => setActiveExplainability(null), []);

  const openExplainability = useCallback(
    async (key: MetricExplainability['metricKey']) => {
      const cached = explainabilityMap?.[key];
      if (cached) {
        setActiveExplainability(cached);
        return;
      }
      try {
        const res = await fetch(`/api/metrics?env=${environment}`);
        if (!res.ok) return;
        const data = await res.json();
        setActiveExplainability(data.explainability?.[key] ?? null);
      } catch {
        // Modal simply does not open; the underlying data is unaffected.
      }
    },
    [explainabilityMap, environment]
  );

  const openLeakWizard = useCallback((leakId: string) => {
    setActiveLeakId(leakId);
    setIsLeakWizardOpen(true);
  }, []);
  const closeLeakWizard = useCallback(() => {
    setIsLeakWizardOpen(false);
    setActiveLeakId(null);
  }, []);

  const addCopilotMessage = useCallback((message: Omit<CopilotMessage, 'id' | 'timestamp'>) => {
    const newMsg: CopilotMessage = {
      ...message,
      id: `msg_${Date.now()}`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setCopilotMessages((prev) => [...prev, newMsg]);
  }, []);

  const runGoldenDemoScenario = useCallback(async () => {
    if (environment !== 'TEST') setEnvironmentState('TEST');

    // Surface the case in the investigation modal even if the demo call fails,
    // so the presenter always lands somewhere useful.
    setPendingCaseId(GOLDEN_DEMO_CASE_ID);

    try {
      const data = await post('/api/test/demo-recovery', {
        caseId: GOLDEN_DEMO_CASE_ID,
      });
      const targetCase = data.case as RecoveryCase | undefined;
      const execution = data.execution as ExecutionOutput | undefined;
      if (targetCase && execution) {
        setRecentRecoveredCase({ caseObj: targetCase, execution });
      }
      await refreshStore();
    } catch (err) {
      // e.g. a viewer-role session — the case still opens for inspection.
      console.warn('Golden demo execution failed:', err);
    }
  }, [environment, post, refreshStore]);

  const value: RecoveryContextType = {
    session,
    signOut,
    isLoading,
    loadError,
    environment,
    setEnvironment,
    cases,
    payments,
    customers,
    policy,
    strategyStats,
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
  };

  return <RecoveryContext.Provider value={value}>{children}</RecoveryContext.Provider>;
}

export function useRecovery() {
  const context = useContext(RecoveryContext);
  if (!context) {
    throw new Error('useRecovery must be used within a RecoveryProvider');
  }
  return context;
}
