import { NextRequest, NextResponse } from 'next/server';
import { destroySession } from '@/lib/auth/session';
import { clearSessionCookie, readSessionCookie } from '@/lib/auth/cookies';
import { serverError } from '@/lib/api/validation';

export async function POST(req: NextRequest) {
  try {
    const token = readSessionCookie(req);
    if (token) await destroySession(token);

    const res = NextResponse.json({ ok: true });
    clearSessionCookie(res);
    return res;
  } catch (err) {
    return serverError(err);
  }
}
