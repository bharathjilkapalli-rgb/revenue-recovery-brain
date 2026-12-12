import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuth, unauthorized } from '@/lib/auth/guard';
import { orchestrateRecoveryCase } from '@/lib/agents/orchestrator';
import { getStore } from '@/lib/db/store';
import { parseBody, serverError } from '@/lib/api/validation';
import type { Customer, MerchantPolicy, Payment } from '@/types';

const bodySchema = z.object({
  payment: z.object({}).passthrough(),
  customer: z.object({}).passthrough(),
  policy: z.object({}).passthrough().optional(),
});

/**
 * Runs the agent pipeline for an ad-hoc payment/customer pair and returns the
 * reasoning without persisting anything — useful for demos and diagnostics.
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await getAuth(req);
    if (!auth) return unauthorized();

    const body = await parseBody(req, bodySchema);
    if (!body.ok) return body.response;

    const payment = body.data.payment as unknown as Payment;
    const customer = body.data.customer as unknown as Customer;

    if (!payment?.externalPaymentId || !customer?.id) {
      return NextResponse.json(
        { error: 'Both payment and customer objects are required in request body.' },
        { status: 400 }
      );
    }

    // Default to the caller's own policy so an ad-hoc run cannot bypass
    // their guardrails by omitting the field.
    const policy = body.data.policy
      ? (body.data.policy as unknown as MerchantPolicy)
      : await getStore(auth.organizationId, 'TEST').getPolicy();

    const result = orchestrateRecoveryCase(payment, customer, policy);
    return NextResponse.json(result);
  } catch (err) {
    return serverError(err);
  }
}
