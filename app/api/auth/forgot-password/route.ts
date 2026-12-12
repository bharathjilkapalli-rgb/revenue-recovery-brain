import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { getDatabase } from '@/lib/db/client';
import * as schema from '@/lib/db/schema';
import { createAuthToken, PASSWORD_RESET_TTL_MS } from '@/lib/auth/authTokens';
import { sendEmail } from '@/lib/email/driver';
import { enforceRateLimit, rateLimit, tooManyRequests } from '@/lib/api/rateLimit';
import { parseBody, requestOrigin, serverError } from '@/lib/api/validation';
import { log } from '@/lib/log';

const forgotSchema = z.object({ email: z.email() });

/**
 * Step 1 of password recovery.
 *
 * Always answers 200 with the same body — whether or not the address has an
 * account — so the endpoint cannot be used to enumerate registered emails.
 * Rate limited per IP and per address to stop token flooding.
 */
export async function POST(req: NextRequest) {
  try {
    const ipLimited = enforceRateLimit(req, 'auth:forgot:ip', 5, 60 * 60_000);
    if (ipLimited) return ipLimited;

    const body = await parseBody(req, forgotSchema);
    if (!body.ok) return body.response;

    const email = body.data.email.trim().toLowerCase();
    const accountLimited = rateLimit(`auth:forgot:acct:${email}`, 5, 60 * 60_000);
    if (!accountLimited.ok) return tooManyRequests(accountLimited.retryAfterSeconds);

    const db = await getDatabase();
    const user = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, email))
      .get();

    let devLink: string | undefined;
    if (user) {
      const { token } = await createAuthToken(user.id, 'PASSWORD_RESET', PASSWORD_RESET_TTL_MS);
      const link = `${requestOrigin(req)}/reset-password?token=${token}`;
      try {
        const sent = await sendEmail({
          to: user.email,
          subject: 'Reset your password — Revenue Recovery Brain',
          text:
            `We received a request to reset your password.\n\n` +
            `Choose a new password here (the link is valid for 30 minutes):\n${link}\n\n` +
            `If you didn't request this, you can ignore this email — your password stays unchanged.`,
        });
        devLink = sent.devLink;
      } catch (err) {
        log.warn('email.reset_send_failed', {
          userId: user.id,
          error: err instanceof Error ? err.message : String(err),
        });
      }
      log.info('auth.password_reset_requested', { userId: user.id });
    }

    return NextResponse.json({ ok: true, ...(devLink ? { devLink } : {}) });
  } catch (err) {
    return serverError(err);
  }
}
