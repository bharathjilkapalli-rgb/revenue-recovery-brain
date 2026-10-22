import { NextRequest, NextResponse } from 'next/server';
import { orchestrateRecoveryCase } from '@/lib/agents/orchestrator';
import { DEFAULT_MERCHANT_POLICY } from '@/lib/agents/guardrailAgent';
import { Payment, Customer } from '@/types';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { payment, customer, policy } = body as {
      payment: Payment;
      customer: Customer;
      policy?: typeof DEFAULT_MERCHANT_POLICY;
    };

    if (!payment || !customer) {
      return NextResponse.json(
        { error: 'Both payment and customer objects are required in request body.' },
        { status: 400 }
      );
    }

    const result = orchestrateRecoveryCase(payment, customer, policy || DEFAULT_MERCHANT_POLICY);
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}
