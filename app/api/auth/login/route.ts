import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { authenticate, createSession } from '@/lib/auth/session';
import { applySessionCookie } from '@/lib/auth/cookies';
import { parseBody, serverError } from '@/lib/api/validation';

const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1).max(128),
});

export async function POST(req: NextRequest) {
  try {
    const body = await parseBody(req, loginSchema);
    if (!body.ok) return body.response;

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
