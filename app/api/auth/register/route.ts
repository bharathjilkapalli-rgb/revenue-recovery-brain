import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { AuthError, createSession, registerUser } from '@/lib/auth/session';
import { applySessionCookie } from '@/lib/auth/cookies';
import { parseBody, serverError } from '@/lib/api/validation';
import { enforceRateLimit } from '@/lib/api/rateLimit';
import { sendVerificationEmail } from '@/lib/auth/verification';

const registerSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.email(),
  password: z.string().min(8).max(128),
  organizationName: z.string().trim().min(1).max(80),
});

export async function POST(req: NextRequest) {
  try {
    const ipLimited = enforceRateLimit(req, 'auth:register', 5, 60 * 60_000);
    if (ipLimited) return ipLimited;

    const body = await parseBody(req, registerSchema);
    if (!body.ok) return body.response;

    const result = await registerUser(body.data);

    // Verification email is best-effort: registration must not depend on
    // the email provider being reachable. The console driver hands back the
    // link outside production so the flow is testable without a provider.
    const devLink = await sendVerificationEmail(
      req,
      result.userId,
      body.data.email.trim().toLowerCase()
    );

    const session = await createSession(result.userId, result.organizationId);
    const res = NextResponse.json({
      ok: true,
      organizationId: result.organizationId,
      role: result.role,
      ...(devLink ? { devLink } : {}),
    });
    applySessionCookie(res, session.token, session.expiresAt);
    return res;
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.code === 'EMAIL_TAKEN' ? 409 : 400 }
      );
    }
    return serverError(err);
  }
}
