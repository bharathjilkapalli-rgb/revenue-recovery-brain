import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuth, hasAtLeast, unauthorized, forbidden } from '@/lib/auth/guard';
import { getStore } from '@/lib/db/store';
import { createAuditLog } from '@/lib/db/audit';
import { orchestrateRecoveryCase } from '@/lib/agents/orchestrator';
import { parseBody, serverError } from '@/lib/api/validation';
import type { Customer, FailureReason, Payment, PaymentMethod, CustomerSegment } from '@/types';

const bodySchema = z.object({
  customerName: z.string().trim().min(1).max(60).default('Rohit Kapoor'),
  amount: z.number().min(1).max(10_000_000).default(4999),
  failureReason: z.string().default('Insufficient Funds'),
  paymentMethod: z.string().default('UPI'),
  segment: z.string().default('Loyal Customer'),
  scenarioId: z.string().optional(),
});

/**
 * Sandbox event generator. Hard-disabled outside TEST mode so a demo control
 * can never inject fake cases into a production workspace.
 */
export async function POST(req: NextRequest) {
  try {
    const auth = await getAuth(req);
    if (!auth) return unauthorized();
    if (!hasAtLeast(auth, 'analyst')) {
      return forbidden('Your role cannot generate test events.');
    }

    const body = await parseBody(req, bodySchema);
    if (!body.ok) return body.response;

    const data = body.data;
    const store = getStore(auth.organizationId, 'TEST');

    const paymentId = `pay_test_${Date.now().toString().slice(-6)}`;
    const customerId = `cust_test_${data.customerName.toLowerCase().replace(/[^a-z0-9]/g, '')}`;
    const now = new Date().toISOString();

    const customer: Customer = {
      id: customerId,
      externalCustomerId: customerId,
      name: data.customerName,
      email: `${data.customerName.toLowerCase().replace(/[^a-z0-9]/g, '')}@enterprise.in`,
      phone: '+91 9899001122',
      lifetimeValue: data.amount * 12,
      subscriptionAgeMonths:
        data.segment === 'Loyal Customer' ? 18 : data.segment === 'High-Value Customer' ? 24 : 3,
      preferredPaymentMethod: data.paymentMethod as PaymentMethod,
      preferredPaymentWindow: '19:00-22:00',
      churnScore: data.segment === 'At-Risk Customer' ? 0.75 : 0.12,
      customerSegment: data.segment as CustomerSegment,
      successRate: data.segment === 'At-Risk Customer' ? 0.65 : 0.94,
      createdAt: now,
      updatedAt: now,
    };

    const payment: Payment = {
      id: paymentId,
      externalPaymentId: paymentId,
      customerId: customer.id,
      customerName: customer.name,
      amount: data.amount,
      currency: 'INR',
      status: 'failed',
      method: data.paymentMethod as PaymentMethod,
      failureReason: data.failureReason as FailureReason,
      failureCode: `ERR_${data.failureReason.toUpperCase().replace(/\s+/g, '_')}`,
      retryCount: 1,
      subscriptionId: `sub_test_${Math.floor(1000 + Math.random() * 9000)}`,
      planName: 'Enterprise SaaS Annual',
      createdAt: now,
      updatedAt: now,
    };

    await store.saveCustomer(customer);
    await store.savePayment(payment);

    const recoveryCase = orchestrateRecoveryCase(payment, customer, await store.getPolicy());
    recoveryCase.isDemoCase = true;
    await store.saveCase(recoveryCase);

    await store.addAuditLog(
      createAuditLog(
        'TEST_EVENT_GENERATED',
        'PAYMENT',
        payment.id,
        `Generated Test Mode failure event for ${customer.name} (₹${data.amount}, ${data.failureReason}). Triage case created.`,
        'SYSTEM'
      )
    );

    return NextResponse.json({ success: true, case: recoveryCase });
  } catch (err) {
    return serverError(err);
  }
}
