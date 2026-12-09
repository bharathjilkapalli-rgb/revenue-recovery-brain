import crypto from 'crypto';
import { RazorpayWebhookPayload } from './types';
import { getRazorpayServerConfig } from './client';

export function validateRazorpayWebhookSignature(
  rawBody: string,
  signature: string,
  customSecret?: string
): { isValid: boolean; reason?: string } {
  const config = getRazorpayServerConfig();
  const secret = customSecret || config.webhookSecret;

  // In local test mode without a secret configured, allow controlled test events with warning
  if (!secret) {
    if (config.environment === 'TEST') {
      return {
        isValid: true,
        reason: 'TEST_MODE_NO_SECRET_CONFIGURED: Signature verification bypassed in test environment.',
      };
    }
    return {
      isValid: false,
      reason: 'MISSING_WEBHOOK_SECRET: RAZORPAY_WEBHOOK_SECRET is not configured on the server.',
    };
  }

  if (!signature) {
    return {
      isValid: false,
      reason: 'MISSING_SIGNATURE: X-Razorpay-Signature header is missing.',
    };
  }

  try {
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(rawBody)
      .digest('hex');

    const isValid = crypto.timingSafeEqual(
      Buffer.from(expectedSignature, 'utf8'),
      Buffer.from(signature, 'utf8')
    );

    return {
      isValid,
      reason: isValid ? 'SIGNATURE_VERIFIED' : 'INVALID_SIGNATURE: Signature mismatch.',
    };
  } catch (err) {
    return {
      isValid: false,
      reason: `VERIFICATION_ERROR: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

export function extractEventDetails(payload: RazorpayWebhookPayload): {
  eventId: string;
  eventType: string;
  paymentId?: string;
  orderId?: string;
  paymentLinkId?: string;
  amountRupees?: number;
  status?: string;
  failureReason?: string;
  method?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
} {
  const eventId = `evt_${payload.event}_${payload.created_at || Date.now()}`;
  const eventType = payload.event;

  const payment = payload.payload?.payment?.entity;
  const paymentLink = payload.payload?.payment_link?.entity;

  let amountRupees: number | undefined;
  if (payment?.amount) {
    amountRupees = Math.round(payment.amount / 100);
  } else if (paymentLink?.amount) {
    amountRupees = Math.round(paymentLink.amount / 100);
  }

  return {
    eventId: payment?.id ? `evt_${payment.id}_${payload.event}` : eventId,
    eventType,
    paymentId: payment?.id,
    orderId: payment?.order_id,
    paymentLinkId: paymentLink?.id,
    amountRupees,
    status: payment?.status || paymentLink?.status,
    failureReason: payment?.error_description || payment?.error_reason || 'Bank switch decline',
    method: payment?.method?.toUpperCase() || 'UPI',
    customerName: paymentLink?.customer?.name || payment?.email?.split('@')[0] || 'Customer',
    customerEmail: payment?.email || paymentLink?.customer?.email,
    customerPhone: payment?.contact || paymentLink?.customer?.contact,
  };
}
