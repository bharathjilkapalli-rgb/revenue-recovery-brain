import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/store';
import { runExecutionAgent } from '@/lib/agents/executionAgent';
import { createAuditLog } from '@/lib/db/audit';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const caseId = body.caseId || 'case_pay_test_9820';

    const targetCase = db.getCaseById(caseId, 'TEST') || db.getCases('TEST')[0];
    if (!targetCase) {
      return NextResponse.json({ error: 'Demo case not found' }, { status: 404 });
    }

    // Step 1: Execute Recovery
    const execution = await runExecutionAgent(
      targetCase.payment,
      targetCase.customer,
      targetCase.strategy,
      true // Settle immediately in demo flow
    );

    targetCase.execution = execution;
    targetCase.status = 'RECOVERED';
    targetCase.actualRecoveredAmount = targetCase.payment.amount;
    targetCase.updatedAt = new Date().toISOString();

    db.saveCase(targetCase, 'TEST');

    // Record outcome in Learning Loop
    db.recordStrategyOutcome(
      {
        id: `out_demo_${Date.now()}`,
        recoveryCaseId: targetCase.id,
        strategy: targetCase.strategy.recommendedAction,
        customerSegment: targetCase.customer.customerSegment,
        failureType: targetCase.payment.failureReason,
        result: 'SUCCESS',
        recoveredAmount: targetCase.payment.amount,
        recoveryTimeSeconds: 134,
        createdAt: new Date().toISOString(),
      },
      'TEST'
    );

    db.addAuditLog(
      createAuditLog(
        'DEMO_RECOVERY_COMPLETED',
        'RECOVERY_CASE',
        targetCase.id,
        `Demo Scenario recovery settled: ₹${targetCase.payment.amount} recovered from ${targetCase.customer.name} via ${targetCase.strategy.recommendedAction}.`,
        'AI_AGENT'
      ),
      'TEST'
    );

    return NextResponse.json({
      success: true,
      case: targetCase,
      execution,
      recoveredAmount: targetCase.payment.amount,
      message: 'Demo Recovery Completed Successfully. Label: DEMO RECOVERY',
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
