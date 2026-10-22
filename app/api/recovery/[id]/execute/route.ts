import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/store';
import { runExecutionAgent } from '@/lib/agents/executionAgent';
import { createAuditLog } from '@/lib/db/audit';
import { RecoveryAction } from '@/types';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const caseId = params.id;
    const body = await req.json().catch(() => ({}));
    const customStrategy: RecoveryAction | undefined = body.strategy;
    const isImmediateSettlement: boolean = body.immediateSettlement ?? false;

    const targetCase = db.getCaseById(caseId);
    if (!targetCase) {
      return NextResponse.json({ error: 'Case not found' }, { status: 404 });
    }

    const currentStrategy = customStrategy 
      ? { ...targetCase.strategy, recommendedAction: customStrategy }
      : targetCase.strategy;

    const executionResult = await runExecutionAgent(
      targetCase.payment,
      targetCase.customer,
      currentStrategy,
      isImmediateSettlement
    );

    targetCase.execution = executionResult;
    targetCase.status = isImmediateSettlement ? 'RECOVERED' : 'PENDING_CUSTOMER_ACTION';
    if (isImmediateSettlement) {
      targetCase.actualRecoveredAmount = targetCase.payment.amount;
      db.recordStrategyOutcome({
        id: `out_${Date.now()}`,
        recoveryCaseId: targetCase.id,
        strategy: currentStrategy.recommendedAction,
        customerSegment: targetCase.customer.customerSegment,
        failureType: targetCase.payment.failureReason,
        result: 'SUCCESS',
        recoveredAmount: targetCase.payment.amount,
        recoveryTimeSeconds: 134,
        createdAt: new Date().toISOString(),
      });
    }
    targetCase.updatedAt = new Date().toISOString();

    db.saveCase(targetCase);

    db.addAuditLog(
      createAuditLog(
        'RECOVERY_ACTION_EXECUTED',
        'RECOVERY_CASE',
        caseId,
        `Executed strategy "${currentStrategy.recommendedAction}" for ${targetCase.customer.name}. Generated dynamic link: ${executionResult.paymentLinkUrl}`,
        'AI_AGENT'
      )
    );

    return NextResponse.json({
      success: true,
      case: targetCase,
      execution: executionResult,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
