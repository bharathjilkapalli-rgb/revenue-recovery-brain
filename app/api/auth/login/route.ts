import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { authenticate, createSession } from '@/lib/auth/session';
import { applySessionCookie } from '@/lib/auth/cookies';
import { parseBody, serverError } from '@/lib/api/validation';
import { enforceRateLimit, rateLimit, tooManyRequests } from '@/lib/api/rateLimit';

const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1).max(128),
});

export async function POST(req: NextRequest) {
  try {
    const ipLimited = enforceRateLimit(req, 'auth:login:ip', 20, 15 * 60_000);
    if (ipLimited) return ipLimited;

    const body = await parseBody(req, loginSchema);
    if (!body.ok) return body.response;

    // Per-account cap stops targeted brute force even from rotating IPs.
    const accountLimited = rateLimit(
      `auth:login:acct:${body.data.email.trim().toLowerCase()}`,
      10,
      15 * 60_000
    );
    if (!accountLimited.ok) return tooManyRequests(accountLimited.retryAfterSeconds);

    const identity = await authenticate(body.data.email, body.data.password);
    if (!identity) {
      // Same message for unknown email and wrong password so the endpoint
      // cannot be used to enumerate registered addresses.
      return NextResponse.json({ error: 'Invalid email or password.' }, { status: 401 });
    }

    const session = await createSession(identity.userId, identity.organizationId);
    const res = NextResponse.json({
      ok: true,
      organizationId: identity.organizationId,
      role: identity.role,
    });
    applySessionCookie(res, session.token, session.expiresAt);
    return res;
  } catch (err) {
    return serverError(err);
  }
}
