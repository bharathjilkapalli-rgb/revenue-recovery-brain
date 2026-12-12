import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuth, hasAtLeast, unauthorized, forbidden } from '@/lib/auth/guard';
import { getStore } from '@/lib/db/store';
import { parseBody, readEnvironment, serverError } from '@/lib/api/validation';
import type { RecoveryAction } from '@/types';

const bodySchema = z.object({
  action: z.string().min(1).max(60),
});

const VALID_ACTIONS: RecoveryAction[] = [
  'SEND_PAYMENT_LINK',
  'SMART_RETRY_NOW',
  'RETRY_AT_OPTIMAL_TIME',
  'SUGGEST_ALTERNATE_PAYMENT_METHOD',
  'SEND_PERSONALIZED_REMINDER',
  'OFFER_PLAN_DOWNGRADE',
  'ESCALATE_TO_HUMAN',
  'STOP_RECOVERY',
];

/** Lets an operator override the Strategy Agent's pick for one case. */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuth(req);
    if (!auth) return unauthorized();
    if (!hasAtLeast(auth, 'analyst')) {
      return forbidden('Your role cannot change recovery strategies.');
    }

    const body = await parseBody(req, bodySchema);
    if (!body.ok) return body.response;

    const action = body.data.action as RecoveryAction;
    if (!VALID_ACTIONS.includes(action)) {
      return NextResponse.json({ error: 'Unknown recovery action.' }, { status: 400 });
    }

    const environment = readEnvironment(req);
    const store = getStore(auth.organizationId, environment);

    const targetCase = await store.getCaseById((await params).id);
    if (!targetCase) {
      return NextResponse.json({ error: 'Case not found' }, { status: 404 });
    }

    const alternative = targetCase.strategy.alternativeActions.find(
      (a) => a.action === action
    );

    targetCase.strategy = {
      ...targetCase.strategy,
      recommendedAction: action,
      recoveryProbability:
        alternative?.recoveryProbability ?? targetCase.strategy.recoveryProbability,
      expectedRecoveryValue:
        alternative?.expectedValue ?? targetCase.strategy.expectedRecoveryValue,
      confidence: alternative?.confidence ?? targetCase.strategy.confidence,
      reasoning: alternative?.reasoning ?? targetCase.strategy.reasoning,
    };
    targetCase.updatedAt = new Date().toISOString();

    await store.saveCase(targetCase);

    return NextResponse.json({ success: true, case: targetCase });
  } catch (err) {
    return serverError(err);
  }
}
