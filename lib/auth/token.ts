/**
 * Stateless session token signing.
 *
 * Cookie value: `<sessionId>.<expiresAtEpochMs>.<hmac-sha256>`
 *
 * Kept free of any database import so it can be used from Next.js middleware
 * (Edge runtime), which cannot load better-sqlite3. Route handlers verify the
 * signature here and then resolve the session row for revocation + tenancy.
 */

export const SESSION_COOKIE = 'rrb_session';
export const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

const DEV_SECRET = 'development-only-insecure-session-secret';
let cachedDevSecret: string | null = null;

export function getSessionSecret(): string {
  const fromEnv = process.env.SESSION_SECRET;
  if (fromEnv && fromEnv.length >= 32) return fromEnv;

  if (process.env.NODE_ENV === 'production') {
    throw new Error(
      'SESSION_SECRET must be set to a random value of at least 32 characters in production.'
    );
  }

  // Development only: a stable per-process secret so login survives dev server
  // restarts without requiring configuration.
  if (!cachedDevSecret) {
    cachedDevSecret = DEV_SECRET;
    console.warn(
      '[auth] SESSION_SECRET is not set — using the insecure development secret. Set SESSION_SECRET before deploying.'
    );
  }
  return cachedDevSecret;
}

function toHex(buffer: ArrayBuffer): string {
  return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** Constant-time hex comparison so signatures cannot be brute-forced by timing. */
function timingSafeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hmacHex(secret: string, data: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(data));
  return toHex(signature);
}

export async function sha256Hex(data: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data));
  return toHex(digest);
}

export interface SessionClaims {
  sessionId: string;
  expiresAt: number;
}

/** Signs a new cookie value for the given session id. */
export async function signSessionToken(
  sessionId: string,
  expiresAt: number
): Promise<string> {
  const payload = `${sessionId}.${expiresAt}`;
  const signature = await hmacHex(getSessionSecret(), payload);
  return `${payload}.${signature}`;
}

/**
 * Verifies signature and expiry without touching the database.
 * Returns null for anything that was not issued by this application.
 */
export async function verifySessionToken(token: string): Promise<SessionClaims | null> {
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  const [sessionId, expiresRaw, signature] = parts;
  if (!sessionId || !expiresRaw || !signature) return null;

  const payload = `${sessionId}.${expiresRaw}`;
  const expected = await hmacHex(getSessionSecret(), payload);
  if (!timingSafeEqualHex(signature.toLowerCase(), expected)) return null;

  const expiresAt = Number(expiresRaw);
  if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) return null;

  return { sessionId, expiresAt };
}
