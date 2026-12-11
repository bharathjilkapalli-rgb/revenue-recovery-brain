import { NextRequest, NextResponse } from 'next/server';
import { SESSION_COOKIE, verifySessionToken } from '@/lib/auth/token';

const PUBLIC_PATHS = new Set([
  '/login',
  '/register',
  '/favicon.ico',
  '/api/health',
]);

const PUBLIC_PREFIXES = ['/api/auth/', '/api/webhooks/', '/_next/', '/icons/'];

const UNSAFE_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function isPublic(pathname: string): boolean {
  if (PUBLIC_PATHS.has(pathname)) return true;
  return PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix));
}

/**
 * CSRF guard: rejects cross-origin state-changing requests.
 *
 * Browsers attach an `Origin` header to every cross-origin write; same-origin
 * requests either match our host or omit the header entirely. Server-to-server
 * callers (Razorpay webhooks, curl) never send `Origin`, so they pass. Combined
 * with the SameSite=Lax session cookie this closes the CSRF surface.
 */
function isCrossOriginWrite(req: NextRequest): boolean {
  if (!UNSAFE_METHODS.has(req.method)) return false;
  const origin = req.headers.get('origin');
  if (!origin) return false; // non-browser client — nothing to forge
  try {
    return new URL(origin).host !== req.nextUrl.host;
  } catch {
    return true; // malformed Origin header → treat as hostile
  }
}

/**
 * Edge-side gate.
 *
 * Only verifies the cookie signature and expiry (no database — better-sqlite3
 * cannot run here). Authoritative checks — revocation, tenancy, roles — happen
 * in each route handler via `getAuth()`.
 */
export async function proxy(req: NextRequest) {
  if (isCrossOriginWrite(req)) {
    return NextResponse.json({ error: 'Cross-origin request rejected.' }, { status: 403 });
  }

  const { pathname } = req.nextUrl;

  if (isPublic(pathname)) return NextResponse.next();

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  const claims = token ? await verifySessionToken(token) : null;

  if (!claims) {
    if (pathname.startsWith('/api/')) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }
    const loginUrl = new URL('/login', req.url);
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Everything except static assets and image optimisation.
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:png|jpg|jpeg|gif|svg|webp|ico|css|js|map)$).*)',
  ],
};
