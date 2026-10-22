import { StrategyPerformanceStat, RecoveryAction, StrategyOutcomeRecord } from '@/types';
import { db } from '@/lib/db/store';

export function recordLearningOutcome(
  caseId: string,
  action: RecoveryAction,
  amount: number,
  isSuccess: boolean,
  customerSegment: any = 'Loyal Customer',
  failureType: any = 'Insufficient Funds',
  recoveryTimeSeconds: number = 134
): void {
  const outcome: StrategyOutcomeRecord = {
    id: `out_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`,
    recoveryCaseId: caseId,
    strategy: action,
    customerSegment,
    failureType,
    result: isSuccess ? 'SUCCESS' : 'FAILURE',
    recoveredAmount: isSuccess ? amount : 0,
    recoveryTimeSeconds,
    createdAt: new Date().toISOString(),
  };

  db.recordStrategyOutcome(outcome);
}
