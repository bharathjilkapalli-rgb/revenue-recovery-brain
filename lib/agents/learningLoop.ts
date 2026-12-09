import { RecoveryAction, StrategyOutcomeRecord } from '@/types';

/**
 * Builds a learning-loop outcome record.
 *
 * Pure by design: persistence belongs to the repository layer (`store.ts`),
 * so this helper stays usable from the server, the browser and tests alike.
 */
export function createLearningOutcome(params: {
  caseId: string;
  action: RecoveryAction;
  amount: number;
  isSuccess: boolean;
  customerSegment?: string;
  failureType?: string;
  recoveryTimeSeconds?: number;
}): StrategyOutcomeRecord {
  return {
    id: `out_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`,
    recoveryCaseId: params.caseId,
    strategy: params.action,
    customerSegment: (params.customerSegment ?? 'Loyal Customer') as StrategyOutcomeRecord['customerSegment'],
    failureType: (params.failureType ?? 'Insufficient Funds') as StrategyOutcomeRecord['failureType'],
    result: params.isSuccess ? 'SUCCESS' : 'FAILURE',
    recoveredAmount: params.isSuccess ? params.amount : 0,
    recoveryTimeSeconds: params.recoveryTimeSeconds ?? 134,
    createdAt: new Date().toISOString(),
  };
}
