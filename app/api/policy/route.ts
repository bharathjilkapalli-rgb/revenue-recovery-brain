import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuth, hasAtLeast, unauthorized, forbidden } from '@/lib/auth/guard';
import { getStore } from '@/lib/db/store';
import { parseBody, readEnvironment, serverError } from '@/lib/api/validation';

const RECOVERY_ACTIONS = [
  'SEND_PAYMENT_LINK',
  'SMART_RETRY_NOW',
  'RETRY_AT_OPTIMAL_TIME',
  'SUGGEST_ALTERNATE_PAYMENT_METHOD',
  'SEND_PERSONALIZED_REMINDER',
  'OFFER_PLAN_DOWNGRADE',
  'ESCALATE_TO_HUMAN',
  'STOP_RECOVERY',
] as const;

const policySchema = z.object({
  maximumRetryAttempts: z.number().int().min(0).max(10).optional(),
  maximumContactAttempts: z.number().int().min(0).max(20).optional(),
  automaticRecoveryLimit: z.number().min(0).max(10_000_000).optional(),
  highValueApprovalThreshold: z.number().min(0).max(10_000_000).optional(),
  allowPlanDowngrades: z.boolean().optional(),
  requireApprovalForHighRisk: z.boolean().optional(),
  allowedActions: z.array(z.enum(RECOVERY_ACTIONS)).max(20).optional(),
  blockedActions: z.array(z.enum(RECOVERY_ACTIONS)).max(20).optional(),
});

/** Guardrail policy is a merchant control — admins and owners only. */
export async function POST(req: NextRequest) {
  try {
    const auth = await getAuth(req);
    if (!auth) return unauthorized();
    if (!hasAtLeast(auth, 'admin')) {
      return forbidden('Only owners and admins can change guardrail policy.');
    }

    const body = await parseBody(req, policySchema);
    if (!body.ok) return body.response;

    const environment = readEnvironment(req);
    const store = getStore(auth.organizationId, environment);

    const policy = await store.updatePolicy(body.data);

    return NextResponse.json({ ok: true, policy });
  } catch (err) {
    return serverError(err);
  }
}
