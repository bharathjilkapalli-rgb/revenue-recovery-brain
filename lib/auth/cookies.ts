import type { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE } from './token';

/**
 * Cookie helpers built on the request/response API.
 *
 * Reading from `NextRequest` and writing on `NextResponse` (instead of the
 * async `cookies()` store) keeps every helper synchronous, request-scoped and
 * directly testable — no Next.js request context required.
 */

/** Sets the session cookie on a response being built. */
export function applySessionCookie(res: NextResponse, token: string, expiresAt: number): void {
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: new Date(expiresAt),
  });
}

/** Expires the session cookie on a response being built. */
export function clearSessionCookie(res: NextResponse): void {
  res.cookies.delete(SESSION_COOKIE);
}

/** Reads the session cookie from an incoming request. */
export function readSessionCookie(req: NextRequest): string | undefined {
  return req.cookies.get(SESSION_COOKIE)?.value;
}
