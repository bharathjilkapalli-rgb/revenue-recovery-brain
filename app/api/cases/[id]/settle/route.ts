import { NextRequest, NextResponse } from 'next/server';
import { getAuth, hasAtLeast, unauthorized, forbidden } from '@/lib/auth/guard';
import { getStore } from '@/lib/db/store';
import { createAuditLog } from '@/lib/db/audit';
import { readEnvironment, serverError } from '@/lib/api/validation';

/**
 * Simulates the customer completing payment from the phone preview.
 * TEST mode only — in LIVE mode the real `payment.captured` webhook settles it.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuth(req);
    if (!auth) return unauthorized();
    if (!hasAtLeast(auth, 'analyst')) {
      return forbidden('Your role cannot simulate customer payments.');
    }

    const environment = readEnvironment(req);
    if (environment !== 'TEST') {
      return forbidden('Customer payment can only be simulated in TEST mode.');
    }

    const store = getStore(auth.organizationId, environment);
    const targetCase = await store.getCaseById((await params).id);
    if (!targetCase) {
      return NextResponse.json({ error: 'Case not found' }, { status: 404 });
    }

    targetCase.status = 'RECOVERED';
    targetCase.actualRecoveredAmount = targetCase.payment.amount;
    targetCase.updatedAt = new Date().toISOString();

    await store.saveCase(targetCase);

    await store.recordStrategyOutcome({
      id: `out_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`,
      recoveryCaseId: targetCase.id,
      strategy: targetCase.strategy.recommendedAction,
      customerSegment: targetCase.customer.customerSegment,
      failureType: targetCase.payment.failureReason,
      result: 'SUCCESS',
      recoveredAmount: targetCase.payment.amount,
      recoveryTimeSeconds: 120,
      createdAt: new Date().toISOString(),
    });

    await store.addAuditLog(
      createAuditLog(
        'PAYMENT_CONFIRMED_WEBHOOK',
        'RECOVERY_CASE',
        targetCase.id,
        `Customer authorized payment of ₹${targetCase.payment.amount.toLocaleString('en-IN')}. Case closed as RECOVERED.`,
        'WEBHOOK',
        'razorpay.simulated'
      )
    );

    return NextResponse.json({ success: true, case: targetCase });
  } catch (err) {
    return serverError(err);
  }
}
