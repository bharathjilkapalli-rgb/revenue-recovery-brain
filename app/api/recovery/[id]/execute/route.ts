import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuth, hasAtLeast, unauthorized, forbidden } from '@/lib/auth/guard';
import { getStore } from '@/lib/db/store';
import { createAuditLog } from '@/lib/db/audit';
import { runExecutionAgent } from '@/lib/agents/executionAgent';
import { parseBody, readEnvironment, serverError } from '@/lib/api/validation';

const bodySchema = z.object({
  strategy: z.string().optional(),
  immediateSettlement: z.boolean().optional(),
});

/**
 * Dispatches the recovery action for a case.
 *
 * Executes server-side only: the Razorpay key never reaches the browser, and
 * `immediateSettlement` (which fakes a capture) is refused outside TEST mode.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuth(req);
    if (!auth) return unauthorized();
    if (!hasAtLeast(auth, 'admin')) {
      return forbidden('Only owners and admins can dispatch recovery actions.');
    }

    const parsed = await parseBody(req, bodySchema);
    const body = parsed.ok ? parsed.data : { strategy: undefined, immediateSettlement: undefined };

    const environment = readEnvironment(req);
    if (body.immediateSettlement && environment !== 'TEST') {
      return forbidden('Settlement can only be simulated in TEST mode.');
    }

    const store = getStore(auth.organizationId, environment);
    const targetCase = await store.getCaseById((await params).id);
    if (!targetCase) {
      return NextResponse.json({ error: 'Case not found' }, { status: 404 });
    }

    const currentStrategy = body.strategy
      ? { ...targetCase.strategy, recommendedAction: body.strategy as never }
      : targetCase.strategy;

    const executionResult = await runExecutionAgent(
      targetCase.payment,
      targetCase.customer,
      currentStrategy,
      body.immediateSettlement ?? false
    );

    targetCase.execution = executionResult;
    targetCase.status = body.immediateSettlement ? 'RECOVERED' : 'PENDING_CUSTOMER_ACTION';
    if (body.immediateSettlement) {
      targetCase.actualRecoveredAmount = targetCase.payment.amount;
      await store.recordStrategyOutcome({
        id: `out_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`,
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

    await store.saveCase(targetCase);

    await store.addAuditLog(
      createAuditLog(
        'RECOVERY_ACTION_EXECUTED',
        'RECOVERY_CASE',
        targetCase.id,
        `Executed strategy "${currentStrategy.recommendedAction}" for ${targetCase.customer.name}. Generated dynamic link: ${executionResult.paymentLinkUrl}`,
        'AI_AGENT'
      )
    );

    return NextResponse.json({
      success: true,
      case: targetCase,
      execution: executionResult,
    });
  } catch (err) {
    return serverError(err);
  }
}
