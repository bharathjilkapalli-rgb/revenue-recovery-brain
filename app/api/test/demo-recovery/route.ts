import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuth, hasAtLeast, unauthorized, forbidden } from '@/lib/auth/guard';
import { getStore } from '@/lib/db/store';
import { createAuditLog } from '@/lib/db/audit';
import { runExecutionAgent } from '@/lib/agents/executionAgent';
import { parseBody, serverError } from '@/lib/api/validation';

const bodySchema = z.object({
  caseId: z.string().optional(),
});

/** Golden-path demo: executes and settles a case immediately. TEST only. */
export async function POST(req: NextRequest) {
  try {
    const auth = await getAuth(req);
    if (!auth) return unauthorized();
    if (!hasAtLeast(auth, 'analyst')) {
      return forbidden('Your role cannot run the demo recovery.');
    }

    const body = await parseBody(req, bodySchema);
    const caseId = body.ok ? body.data.caseId : undefined;

    const store = getStore(auth.organizationId, 'TEST');

    const targetCase =
      (caseId ? await store.getCaseById(caseId) : null) ?? (await store.getCases())[0];
    if (!targetCase) {
      return NextResponse.json({ error: 'Demo case not found' }, { status: 404 });
    }

    const execution = await runExecutionAgent(
      targetCase.payment,
      targetCase.customer,
      targetCase.strategy,
      true
    );

    targetCase.execution = execution;
    targetCase.status = 'RECOVERED';
    targetCase.actualRecoveredAmount = targetCase.payment.amount;
    targetCase.updatedAt = new Date().toISOString();

    await store.saveCase(targetCase);

    await store.recordStrategyOutcome({
      id: `out_demo_${Date.now()}`,
      recoveryCaseId: targetCase.id,
      strategy: targetCase.strategy.recommendedAction,
      customerSegment: targetCase.customer.customerSegment,
      failureType: targetCase.payment.failureReason,
      result: 'SUCCESS',
      recoveredAmount: targetCase.payment.amount,
      recoveryTimeSeconds: 134,
      createdAt: new Date().toISOString(),
    });

    await store.addAuditLog(
      createAuditLog(
        'DEMO_RECOVERY_COMPLETED',
        'RECOVERY_CASE',
        targetCase.id,
        `Demo Scenario recovery settled: ₹${targetCase.payment.amount} recovered from ${targetCase.customer.name} via ${targetCase.strategy.recommendedAction}.`,
        'AI_AGENT'
      )
    );

    return NextResponse.json({
      success: true,
      case: targetCase,
      execution,
      recoveredAmount: targetCase.payment.amount,
      message: 'Demo Recovery Completed Successfully. Label: DEMO RECOVERY',
    });
  } catch (err) {
    return serverError(err);
  }
}
