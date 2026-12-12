import { NextRequest } from 'next/server';
import { createAuthToken, EMAIL_VERIFY_TTL_MS } from './authTokens';
import { sendEmail } from '@/lib/email/driver';
import { requestOrigin } from '@/lib/api/validation';
import { log } from '@/lib/log';

/**
 * Sends the email-verification link for a newly registered (or unverified)
 * account. Failures are logged, never thrown — a flaky email provider must
 * not break registration.
 *
 * Returns the dev-only link (console driver, non-production) for tests and
 * local development; undefined in production.
 */
export async function sendVerificationEmail(
  req: NextRequest,
  userId: string,
  email: string
): Promise<string | undefined> {
  try {
    const { token } = await createAuthToken(userId, 'EMAIL_VERIFY', EMAIL_VERIFY_TTL_MS);
    const link = `${requestOrigin(req)}/verify-email?token=${token}`;

    const result = await sendEmail({
      to: email,
      subject: 'Verify your email — Revenue Recovery Brain',
      text:
        `Welcome to Revenue Recovery Brain!\n\n` +
        `Confirm your email address to secure your account:\n${link}\n\n` +
        `This link expires in 24 hours. If you didn't create this account, you can safely ignore this email.`,
    });

    log.info('email.verification_sent', { userId });
    return result.devLink;
  } catch (err) {
    log.warn('email.verification_failed', {
      userId,
      error: err instanceof Error ? err.message : String(err),
    });
    return undefined;
  }
}
