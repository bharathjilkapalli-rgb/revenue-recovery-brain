import { NextRequest, NextResponse } from 'next/server';
import { getAuth, hasAtLeast, unauthorized, forbidden } from '@/lib/auth/guard';
import { getStore } from '@/lib/db/store';
import { createAuditLog } from '@/lib/db/audit';
import { readEnvironment, serverError } from '@/lib/api/validation';

/**
 * Human sign-off for a case that exceeded the high-value ceiling.
 * Requires the admin role — this is the control the guardrail engine points at.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuth(req);
    if (!auth) return unauthorized();
    if (!hasAtLeast(auth, 'admin')) {
      return forbidden('Only owners and admins can approve high-value cases.');
    }

    const environment = readEnvironment(req);
    const store = getStore(auth.organizationId, environment);

    const targetCase = await store.getCaseById((await params).id);
    if (!targetCase) {
      return NextResponse.json({ error: 'Case not found' }, { status: 404 });
    }

    targetCase.guardrail = {
      ...targetCase.guardrail,
      status: 'APPROVED',
      requiresHumanApproval: false,
      reason: 'Approved explicitly by Merchant Admin override.',
    };
    targetCase.status = 'RECOVERY_READY';
    targetCase.updatedAt = new Date().toISOString();

    await store.saveCase(targetCase);

    await store.addAuditLog(
      createAuditLog(
        'CASE_APPROVED_MANUALLY',
        'RECOVERY_CASE',
        targetCase.id,
        `Merchant Admin granted approval for high-value case ${targetCase.id} (${targetCase.customer.name}, ₹${targetCase.payment.amount}).`,
        'MERCHANT_USER',
        auth.userId
      )
    );

    return NextResponse.json({
      success: true,
      case: targetCase,
    });
  } catch (err) {
    return serverError(err);
  }
}
