import { getRazorpayServerConfig } from './client';
import { RazorpayPaymentEntity } from './types';

export async function fetchRazorpayPayment(paymentId: string): Promise<RazorpayPaymentEntity | null> {
  const config = getRazorpayServerConfig();

  if (config.isConfigured && config.keyId && config.keySecret) {
    try {
      const authHeader = 'Basic ' + Buffer.from(`${config.keyId}:${config.keySecret}`).toString('base64');
      const response = await fetch(`https://api.razorpay.com/v1/payments/${paymentId}`, {
        headers: {
          'Authorization': authHeader,
        },
      });

      if (response.ok) {
        return (await response.json()) as RazorpayPaymentEntity;
      }
    } catch (err) {
      console.warn('Error fetching payment from Razorpay:', err);
    }
  }

  return null;
}
