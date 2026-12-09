import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE, verifySessionToken } from './token';
import { loadSession, type AuthContext } from './session';

/**
 * Resolves the authenticated caller for a request, or null.
 * Every data endpoint must call this — there is no anonymous access path.
 */
export async function getAuth(req: NextRequest): Promise<AuthContext | null> {
  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const claims = await verifySessionToken(token);
  if (!claims) return null;

  return loadSession(token, claims);
}

export function unauthorized(message = 'Authentication required.'): NextResponse {
  return NextResponse.json({ error: message }, { status: 401 });
}

export function forbidden(message = 'You do not have permission to do that.'): NextResponse {
  return NextResponse.json({ error: message }, { status: 403 });
}

export type Role = 'owner' | 'admin' | 'analyst' | 'viewer';

const ROLE_RANK: Record<Role, number> = {
  viewer: 0,
  analyst: 1,
  admin: 2,
  owner: 3,
};

/** Role hierarchy: owner > admin > analyst > viewer. */
export function hasAtLeast(auth: AuthContext, minimum: Role): boolean {
  return ROLE_RANK[auth.role] >= ROLE_RANK[minimum];
}
