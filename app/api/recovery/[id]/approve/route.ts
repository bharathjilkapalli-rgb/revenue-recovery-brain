import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/store';
import { createAuditLog } from '@/lib/db/audit';

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const caseId = params.id;
    const targetCase = db.getCaseById(caseId);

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

    db.saveCase(targetCase);

    db.addAuditLog(
      createAuditLog(
        'CASE_APPROVED_MANUALLY',
        'RECOVERY_CASE',
        caseId,
        `Merchant Admin granted approval for high-value case ${caseId} (${targetCase.customer.name}, ₹${targetCase.payment.amount}).`,
        'MERCHANT_USER'
      )
    );

    return NextResponse.json({
      success: true,
      case: targetCase,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
