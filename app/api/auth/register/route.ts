import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { AuthError, createSession, registerUser } from '@/lib/auth/session';
import { applySessionCookie } from '@/lib/auth/cookies';
import { parseBody, serverError } from '@/lib/api/validation';

const registerSchema = z.object({
  name: z.string().trim().min(1).max(80),
  email: z.email(),
  password: z.string().min(8).max(128),
  organizationName: z.string().trim().min(1).max(80),
});

export async function POST(req: NextRequest) {
  try {
    const body = await parseBody(req, registerSchema);
    if (!body.ok) return body.response;

    const result = await registerUser(body.data);
    const session = await createSession(result.userId, result.organizationId);
    const res = NextResponse.json({
      ok: true,
      organizationId: result.organizationId,
      role: result.role,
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
