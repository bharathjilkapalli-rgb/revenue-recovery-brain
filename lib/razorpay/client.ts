import { AppEnvironment } from '@/types';

export interface RazorpayConfig {
  keyId: string;
  keySecret: string;
  webhookSecret: string;
  environment: AppEnvironment;
  isConfigured: boolean;
}

export function getRazorpayServerConfig(): RazorpayConfig {
  const keyId = process.env.RAZORPAY_KEY_ID || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
  const rawMode = (process.env.RAZORPAY_MODE || 'test').toUpperCase();
  const environment: AppEnvironment = rawMode === 'LIVE' ? 'LIVE' : 'TEST';

  const isConfigured = Boolean(keyId && keySecret);

  return {
    keyId,
    keySecret,
    webhookSecret,
    environment,
    isConfigured,
  };
}

export function isRazorpayTestMode(): boolean {
  const config = getRazorpayServerConfig();
  return config.environment === 'TEST' || !config.isConfigured;
}
