import { NextRequest, NextResponse } from 'next/server';
import { getAuth, hasAtLeast, unauthorized, forbidden } from '@/lib/auth/guard';
import { getStore } from '@/lib/db/store';
import { createAuditLog } from '@/lib/db/audit';
import { runExecutionAgent } from '@/lib/agents/executionAgent';
import { readEnvironment, serverError } from '@/lib/api/validation';

const MIN_PROBABILITY = 0.75;

/**
 * Batch dispatch for every case the agents already cleared and scored >= 75%.
 * Admin-only because it can create many payment links in one shot.
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await getAuth(req);
    if (!auth) return unauthorized();
    if (!hasAtLeast(auth, 'admin')) {
      return forbidden('Only owners and admins can run bulk recovery.');
    }

    const environment = readEnvironment(req);
    const store = getStore(auth.organizationId, environment);

    const eligible = store
      .getCases()
      .filter(
        (c) =>
          c.status === 'RECOVERY_READY' &&
          c.prediction.recoveryProbability >= MIN_PROBABILITY
      );

    const dispatched: string[] = [];

    // Sequential on purpose: keeps Razorpay call ordering predictable and
    // makes a partial failure visible instead of firing N requests at once.
    for (const targetCase of eligible) {
      const execution = await runExecutionAgent(
        targetCase.payment,
        targetCase.customer,
        targetCase.strategy,
        false
      );

      targetCase.execution = execution;
      targetCase.status = 'PENDING_CUSTOMER_ACTION';
      targetCase.updatedAt = new Date().toISOString();

      store.saveCase(targetCase);
      dispatched.push(targetCase.id);
    }

    store.addAuditLog(
      createAuditLog(
        'BULK_RECOVERY_DISPATCHED',
        'RECOVERY_CASE',
        'batch_queue',
        `Dispatched automated recovery workflows for ${dispatched.length} eligible cases.`,
        'AI_AGENT'
      )
    );

    return NextResponse.json({ success: true, dispatched, count: dispatched.length });
  } catch (err) {
    return serverError(err);
  }
}
