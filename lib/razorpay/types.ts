export type RazorpayWebhookEventType = 
  | 'payment.failed'
  | 'payment.authorized'
  | 'payment.captured'
  | 'order.paid'
  | 'payment_link.paid'
  | 'payment_link.cancelled'
  | 'payment_link.expired'
  | 'subscription.charged'
  | 'subscription.halted'
  | 'subscription.resumed';

export interface RazorpayPaymentEntity {
  id: string;
  entity: 'payment';
  amount: number; // in paise
  currency: string;
  status: 'created' | 'authorized' | 'captured' | 'refunded' | 'failed';
  order_id?: string;
  invoice_id?: string;
  international: boolean;
  method: 'card' | 'upi' | 'netbanking' | 'wallet' | 'emi';
  amount_refunded: number;
  refund_status?: string | null;
  captured: boolean;
  description?: string;
  card_id?: string;
  bank?: string;
  wallet?: string;
  vpa?: string;
  email?: string;
  contact?: string;
  error_code?: string;
  error_description?: string;
  error_source?: string;
  error_step?: string;
  error_reason?: string;
  created_at: number;
}

export interface RazorpayPaymentLinkEntity {
  id: string;
  entity: 'payment_link';
  amount: number; // in paise
  amount_paid: number;
  currency: string;
  status: 'created' | 'partially_paid' | 'paid' | 'cancelled' | 'expired';
  short_url: string;
  reference_id?: string;
  description?: string;
  customer?: {
    name?: string;
    email?: string;
    contact?: string;
  };
  created_at: number;
}

export interface RazorpayWebhookPayload {
  entity: string;
  account_id: string;
  event: RazorpayWebhookEventType;
  contains: string[];
  payload: {
    payment?: {
      entity: RazorpayPaymentEntity;
    };
    payment_link?: {
      entity: RazorpayPaymentLinkEntity;
    };
    order?: {
      entity: Record<string, unknown>;
    };
    subscription?: {
      entity: Record<string, unknown>;
    };
  };
  created_at: number;
}

export interface CreatePaymentLinkParams {
  amount: number; // in Rupees
  currency?: string;
  description: string;
  customer: {
    name: string;
    email?: string;
    contact?: string;
  };
  referenceId: string;
  notify?: {
    sms: boolean;
    email: boolean;
    whatsapp?: boolean;
  };
  expireByMinutes?: number;
}

export interface PaymentLinkResult {
  id: string;
  shortUrl: string;
  amount: number;
  status: string;
  referenceId: string;
  isSimulated: boolean;
  createdAt: string;
}
