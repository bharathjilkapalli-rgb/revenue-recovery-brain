import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/store';
import { orchestrateRecoveryCase } from '@/lib/agents/orchestrator';
import { createAuditLog } from '@/lib/db/audit';
import { Payment, Customer, FailureReason, PaymentMethod, CustomerSegment } from '@/types';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      customerName = 'Rohit Kapoor',
      amount = 4999,
      failureReason = 'Insufficient Funds',
      paymentMethod = 'UPI',
      segment = 'Loyal Customer',
      scenarioId,
    } = body as {
      customerName?: string;
      amount?: number;
      failureReason?: FailureReason;
      paymentMethod?: PaymentMethod;
      segment?: CustomerSegment;
      scenarioId?: string;
    };

    const paymentId = `pay_test_${Date.now().toString().slice(-6)}`;
    const customerId = `cust_test_${customerName.toLowerCase().replace(/[^a-z0-9]/g, '')}`;

    const customer: Customer = {
      id: customerId,
      externalCustomerId: customerId,
      name: customerName,
      email: `${customerName.toLowerCase().replace(/[^a-z0-9]/g, '')}@enterprise.in`,
      phone: '+91 9899001122',
      lifetimeValue: amount * 12,
      subscriptionAgeMonths: segment === 'Loyal Customer' ? 18 : segment === 'High-Value Customer' ? 24 : 3,
      preferredPaymentMethod: paymentMethod,
      preferredPaymentWindow: '19:00-22:00',
      churnScore: segment === 'At-Risk Customer' ? 0.75 : 0.12,
      customerSegment: segment,
      successRate: segment === 'At-Risk Customer' ? 0.65 : 0.94,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const payment: Payment = {
      id: paymentId,
      externalPaymentId: paymentId,
      customerId: customer.id,
      customerName: customer.name,
      amount,
      currency: 'INR',
      status: 'failed',
      method: paymentMethod,
      failureReason,
      failureCode: `ERR_${failureReason.toUpperCase().replace(/\s+/g, '_')}`,
      retryCount: 1,
      subscriptionId: `sub_test_${Math.floor(1000 + Math.random() * 9000)}`,
      planName: 'Enterprise SaaS Annual',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    db.saveCustomer(customer, 'TEST');
    db.savePayment(payment, 'TEST');

    const recoveryCase = orchestrateRecoveryCase(payment, customer, db.getPolicy('TEST'));
    recoveryCase.isDemoCase = true;
    db.saveCase(recoveryCase, 'TEST');

    db.addAuditLog(
      createAuditLog(
        'TEST_EVENT_GENERATED',
        'PAYMENT',
        payment.id,
        `Generated Test Mode failure event for ${customer.name} (₹${amount}, ${failureReason}). Triage case created.`,
        'SYSTEM'
      ),
      'TEST'
    );

    return NextResponse.json({
      success: true,
      case: recoveryCase,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
