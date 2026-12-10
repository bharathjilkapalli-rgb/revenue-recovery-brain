import { describe, it } from 'node:test';
import { expect } from 'expect';
import { NextRequest } from 'next/server';
import { proxy } from '@/proxy';
import { SESSION_COOKIE, signSessionToken } from '@/lib/auth/token';

function request(path: string, cookie?: string): NextRequest {
  const headers: Record<string, string> = {};
  if (cookie) headers.cookie = cookie;
  return new NextRequest(`http://localhost${path}`, { headers });
}

function isNext(res: Response): boolean {
  return res.headers.get('x-middleware-next') === '1';
}

describe('middleware session gate', () => {
  it('redirects unauthenticated page views to /login with a next param', async () => {
    const res = await proxy(request('/intelligence'));
    expect(res.status).toBe(307);
    const location = res.headers.get('location') ?? '';
    expect(location).toContain('/login');
    expect(location).toContain('next=%2Fintelligence');
  });

  it('returns 401 JSON for unauthenticated API calls', async () => {
    const res = await proxy(request('/api/bootstrap'));
    expect(res.status).toBe(401);
    expect((await res.json()).error).toMatch(/Authentication/);
  });

  it('lets public paths through without a session', async () => {
    expect(isNext(await proxy(request('/login')))).toBe(true);
    expect(isNext(await proxy(request('/register')))).toBe(true);
    expect(isNext(await proxy(request('/api/auth/login')))).toBe(true);
    expect(isNext(await proxy(request('/api/webhooks/razorpay')))).toBe(true);
  });

  it('admits requests carrying a valid signed session', async () => {
    const token = await signSessionToken('ses_valid', Date.now() + 60_000);
    const res = await proxy(request('/', `${SESSION_COOKIE}=${token}`));
    expect(isNext(res)).toBe(true);
  });

  it('rejects expired sessions even when the signature is valid', async () => {
    const token = await signSessionToken('ses_expired', Date.now() - 1_000);
    const res = await proxy(request('/', `${SESSION_COOKIE}=${token}`));
    expect(res.status).toBe(307);
    expect(res.headers.get('location') ?? '').toContain('/login');
  });

  it('rejects tampered cookies', async () => {
    const token = await signSessionToken('ses_valid', Date.now() + 60_000);
    const forged = `${token.slice(0, -4)}0000`;
    const res = await proxy(request('/api/bootstrap', `${SESSION_COOKIE}=${forged}`));
    expect(res.status).toBe(401);
  });
});

describe('CSRF origin guard', () => {
  function write(path: string, origin?: string): NextRequest {
    const headers: Record<string, string> = {};
    if (origin) headers.origin = origin;
    return new NextRequest(`http://localhost${path}`, { method: 'POST', headers });
  }

  it('rejects cross-origin state-changing requests', async () => {
    const res = await proxy(write('/api/cases', 'https://evil.example'));
    expect(res.status).toBe(403);
    expect((await res.json()).error).toMatch(/Cross-origin/);
  });

  it('treats a malformed Origin header as hostile', async () => {
    const res = await proxy(write('/api/cases', 'not-a-url'));
    expect(res.status).toBe(403);
  });

  it('admits same-origin writes and non-browser clients (no Origin header)', async () => {
    // Public path: no session needed, so anything but a 403 means the
    // origin guard let it through.
    expect(isNext(await proxy(write('/api/auth/login', 'http://localhost')))).toBe(true);
    expect(isNext(await proxy(write('/api/auth/login')))).toBe(true);
  });

  it('never blocks cross-origin reads', async () => {
    const req = new NextRequest('http://localhost/api/bootstrap', {
      headers: { origin: 'https://evil.example' },
    });
    const res = await proxy(req);
    // Reaches the auth gate (401), not the origin guard (403).
    expect(res.status).toBe(401);
  });
});
