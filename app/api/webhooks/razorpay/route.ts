import { NextRequest, NextResponse } from 'next/server';
import { validateRazorpayWebhookSignature, extractEventDetails } from '@/lib/razorpay/webhooks';
import { RazorpayWebhookPayload } from '@/lib/razorpay/types';
import { db } from '@/lib/db/store';
import { orchestrateRecoveryCase } from '@/lib/agents/orchestrator';
import { createAuditLog } from '@/lib/db/audit';
import { Payment, FailureReason, PaymentMethod } from '@/types';

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get('x-razorpay-signature') || '';

    // Step 1: Validate Webhook Signature
    const validation = validateRazorpayWebhookSignature(rawBody, signature);
    if (!validation.isValid) {
      console.warn('Webhook signature validation failed:', validation.reason);
      return NextResponse.json(
        { error: 'Invalid webhook signature', reason: validation.reason },
        { status: 401 }
      );
    }

    // Step 2: Parse Webhook Payload
    const payload: RazorpayWebhookPayload = JSON.parse(rawBody);
    const details = extractEventDetails(payload);

    // Step 3: Idempotency Check
    if (db.isEventProcessed(details.eventId)) {
      return NextResponse.json({
        status: 'ALREADY_PROCESSED',
        eventId: details.eventId,
        message: 'Duplicate event received and skipped safely.',
      });
    }

    // Save raw webhook event log
    db.saveWebhookEvent({
      id: `wh_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`,
      externalEventId: details.eventId,
      eventType: details.eventType,
      payload,
      signatureValid: true,
      processingStatus: 'PROCESSED',
      receivedAt: new Date().toISOString(),
      processedAt: new Date().toISOString(),
    });

    db.addAuditLog(
      createAuditLog(
        'WEBHOOK_RECEIVED',
        'WEBHOOK',
        details.eventId,
        `Received event ${details.eventType} for payment ${details.paymentId || details.paymentLinkId || 'N/A'}`
      )
    );

    // Step 4: Route Relevant Events
    if (details.eventType === 'payment.failed') {
      const paymentAmount = details.amountRupees || 4999;
      const paymentMethod = (details.method || 'UPI') as PaymentMethod;
      const failureReason = (details.failureReason || 'Temporary Bank Failure') as FailureReason;

      const customerId = `cust_${(details.customerEmail || 'customer').replace(/[^a-zA-Z0-9]/g, '')}`;
      let customer = db.getCustomers().find(c => c.externalCustomerId === customerId);

      if (!customer) {
        customer = {
          id: customerId,
          externalCustomerId: customerId,
          name: details.customerName || 'Subscriber',
          email: details.customerEmail || 'subscriber@example.com',
          phone: details.customerPhone || '+91 9800000000',
          lifetimeValue: paymentAmount * 6,
          subscriptionAgeMonths: 6,
          preferredPaymentMethod: paymentMethod,
          preferredPaymentWindow: '19:00-22:00',
          churnScore: 0.18,
          customerSegment: paymentAmount > 20000 ? 'High-Value Customer' : 'Loyal Customer',
          successRate: 0.92,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };
        db.saveCustomer(customer);
      }

      const payment: Payment = {
        id: details.paymentId || `pay_${Date.now()}`,
        externalPaymentId: details.paymentId || `pay_${Date.now()}`,
        externalOrderId: details.orderId,
        customerId: customer.id,
        customerName: customer.name,
        amount: paymentAmount,
        currency: 'INR',
        status: 'failed',
        method: paymentMethod,
        failureReason,
        failureCode: `ERR_${failureReason.toUpperCase().replace(/\s+/g, '_')}`,
        retryCount: 1,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      db.savePayment(payment);

      // Run Autonomous Agent Pipeline
      const recoveryCase = orchestrateRecoveryCase(payment, customer, db.getPolicy());
      db.saveCase(recoveryCase);

      db.addAuditLog(
        createAuditLog(
          'RECOVERY_CASE_CREATED',
          'RECOVERY_CASE',
          recoveryCase.id,
          `Case created for ${customer.name} (₹${payment.amount}). Diagnosed: ${recoveryCase.diagnosis.rootCause}. Strategy: ${recoveryCase.strategy.recommendedAction}`
        )
      );

      return NextResponse.json({
        success: true,
        action: 'CASE_CREATED',
        caseId: recoveryCase.id,
        status: recoveryCase.status,
      });
    }

    if (details.eventType === 'payment.captured' || details.eventType === 'payment_link.paid' || details.eventType === 'order.paid') {
      const matchPaymentId = details.paymentId;
      const matchLinkId = details.paymentLinkId;

      // Find matching case
      const allCases = db.getCases();
      const targetCase = allCases.find(
        c => (matchPaymentId && (c.paymentId === matchPaymentId || c.payment.externalPaymentId === matchPaymentId)) ||
             (matchLinkId && c.execution?.paymentLinkId === matchLinkId) ||
             (matchLinkId && c.execution?.paymentLinkUrl?.includes(matchLinkId))
      );

      if (targetCase) {
        const recoveredAmount = details.amountRupees || targetCase.payment.amount;
        targetCase.status = 'RECOVERED';
        targetCase.actualRecoveredAmount = recoveredAmount;
        targetCase.updatedAt = new Date().toISOString();

        db.saveCase(targetCase);

        // Record outcome in Learning Loop
        db.recordStrategyOutcome({
          id: `out_${Date.now()}`,
          recoveryCaseId: targetCase.id,
          strategy: targetCase.strategy.recommendedAction,
          customerSegment: targetCase.customer.customerSegment,
          failureType: targetCase.payment.failureReason,
          result: 'SUCCESS',
          recoveredAmount,
          recoveryTimeSeconds: 120,
          createdAt: new Date().toISOString(),
        });

        db.addAuditLog(
          createAuditLog(
            'RECOVERY_SETTLED',
            'RECOVERY_CASE',
            targetCase.id,
            `Payment of ₹${recoveredAmount} confirmed by Razorpay webhook (${details.eventType}). Case closed as RECOVERED.`
          )
        );

        return NextResponse.json({
          success: true,
          action: 'CASE_SETTLED',
          caseId: targetCase.id,
          recoveredAmount,
        });
      }
    }

    return NextResponse.json({
      success: true,
      message: `Event ${details.eventType} recorded successfully.`,
    });
  } catch (err: any) {
    console.error('Webhook processing error:', err);
    return NextResponse.json({ error: err.message || 'Internal Server Error' }, { status: 500 });
  }
}
