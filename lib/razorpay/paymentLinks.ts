import { CreatePaymentLinkParams, PaymentLinkResult } from './types';
import { getRazorpayServerConfig } from './client';

export async function createRazorpayPaymentLink(
  params: CreatePaymentLinkParams
): Promise<PaymentLinkResult> {
  const config = getRazorpayServerConfig();

  // If real credentials are provided, call Razorpay API
  if (config.isConfigured && config.keyId && config.keySecret) {
    try {
      const authHeader = 'Basic ' + Buffer.from(`${config.keyId}:${config.keySecret}`).toString('base64');
      const response = await fetch('https://api.razorpay.com/v1/payment_links', {
        method: 'POST',
        headers: {
          'Authorization': authHeader,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: params.amount * 100, // Razorpay takes paise
          currency: params.currency || 'INR',
          description: params.description,
          reference_id: params.referenceId,
          customer: {
            name: params.customer.name,
            email: params.customer.email,
            contact: params.customer.contact,
          },
          notify: params.notify || {
            sms: true,
            email: true,
            whatsapp: true,
          },
        }),
      });

      if (response.ok) {
        const data = await response.json();
        return {
          id: data.id,
          shortUrl: data.short_url,
          amount: params.amount,
          status: data.status,
          referenceId: params.referenceId,
          isSimulated: false,
          createdAt: new Date().toISOString(),
        };
      }
      console.warn('Razorpay API error, falling back to sandbox link:', await response.text());
    } catch (err) {
      console.warn('Razorpay API connection error:', err);
    }
  }

  // Deterministic Sandbox / Test Mode Link Generation
  const linkId = `plink_test_${Math.floor(100000 + Math.random() * 900000)}`;
  const shortId = params.referenceId.replace(/[^a-zA-Z0-9]/g, '').slice(-8) || `${Math.floor(1000 + Math.random() * 9000)}`;
  const shortUrl = `https://rzp.io/i/test_rec_${shortId}`;

  return {
    id: linkId,
    shortUrl,
    amount: params.amount,
    status: 'created',
    referenceId: params.referenceId,
    isSimulated: true,
    createdAt: new Date().toISOString(),
  };
}
