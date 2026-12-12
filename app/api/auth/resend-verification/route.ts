import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { getAuth } from '@/lib/auth/guard';
import { getDatabase } from '@/lib/db/client';
import * as schema from '@/lib/db/schema';
import { sendVerificationEmail } from '@/lib/auth/verification';
import { enforceRateLimit, rateLimit, tooManyRequests } from '@/lib/api/rateLimit';
import { serverError } from '@/lib/api/validation';

/**
 * Re-sends the verification email to the signed-in user.
 * Always 200 for authenticated callers (no enumeration surface), rate
 * limited per IP and per user.
 */
export async function POST(req: NextRequest) {
  try {
    const ipLimited = enforceRateLimit(req, 'auth:resend:ip', 10, 60 * 60_000);
    if (ipLimited) return ipLimited;

    const auth = await getAuth(req);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const userLimited = rateLimit(`auth:resend:user:${auth.userId}`, 3, 60 * 60_000);
    if (!userLimited.ok) return tooManyRequests(userLimited.retryAfterSeconds);

    const db = await getDatabase();
    const user = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, auth.userId))
      .get();
    if (!user) return NextResponse.json({ error: 'Account not found.' }, { status: 404 });

    if (user.emailVerifiedAt) {
      return NextResponse.json({ ok: true, alreadyVerified: true });
    }

    const devLink = await sendVerificationEmail(req, user.id, user.email);
    return NextResponse.json({ ok: true, ...(devLink ? { devLink } : {}) });
  } catch (err) {
    return serverError(err);
  }
}
