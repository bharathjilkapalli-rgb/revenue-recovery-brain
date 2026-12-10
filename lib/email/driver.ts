import { log } from '@/lib/log';

/**
 * Email delivery with a pluggable driver.
 *
 * - `console` (default, development): prints the message to the server log.
 *   The API layer additionally returns the link in the response when
 *   NODE_ENV !== 'production', so flows are testable without a provider.
 * - `resend`: ships via the Resend HTTP API (no SDK dependency).
 *
 * Configure with EMAIL_PROVIDER=resend, RESEND_API_KEY, EMAIL_FROM.
 */

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
}

export interface EmailResult {
  delivered: boolean;
  /** First URL found in the message — exposed only outside production. */
  devLink?: string;
}

const EMAIL_FROM_DEFAULT = 'Recovery Brain <onboarding@resend.dev>';

function firstLink(text: string): string | undefined {
  return text.match(/https?:\/\/\S+/)?.[0];
}

async function sendViaResend(message: EmailMessage): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) throw new Error('EMAIL_PROVIDER=resend requires RESEND_API_KEY to be set.');

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM ?? EMAIL_FROM_DEFAULT,
      to: [message.to],
      subject: message.subject,
      text: message.text,
    }),
  });

  if (!response.ok) {
    throw new Error(`Resend API rejected the message (HTTP ${response.status}).`);
  }
}

export async function sendEmail(message: EmailMessage): Promise<EmailResult> {
  const provider = process.env.EMAIL_PROVIDER ?? 'console';

  if (provider === 'resend') {
    await sendViaResend(message);
    return { delivered: true };
  }

  // Console driver — development and CI default.
  log.info('email.console', { to: message.to, subject: message.subject, body: message.text });

  const isProduction = process.env.NODE_ENV === 'production';
  return {
    delivered: true,
    ...(isProduction ? {} : { devLink: firstLink(message.text) }),
  };
}
