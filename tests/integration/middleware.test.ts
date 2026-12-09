import { describe, it } from 'node:test';
import { expect } from 'expect';
import { NextRequest } from 'next/server';
import { middleware } from '@/middleware';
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
    const res = await middleware(request('/intelligence'));
    expect(res.status).toBe(307);
    const location = res.headers.get('location') ?? '';
    expect(location).toContain('/login');
    expect(location).toContain('next=%2Fintelligence');
  });

  it('returns 401 JSON for unauthenticated API calls', async () => {
    const res = await middleware(request('/api/bootstrap'));
    expect(res.status).toBe(401);
    expect((await res.json()).error).toMatch(/Authentication/);
  });

  it('lets public paths through without a session', async () => {
    expect(isNext(await middleware(request('/login')))).toBe(true);
    expect(isNext(await middleware(request('/register')))).toBe(true);
    expect(isNext(await middleware(request('/api/auth/login')))).toBe(true);
    expect(isNext(await middleware(request('/api/webhooks/razorpay')))).toBe(true);
  });

  it('admits requests carrying a valid signed session', async () => {
    const token = await signSessionToken('ses_valid', Date.now() + 60_000);
    const res = await middleware(request('/', `${SESSION_COOKIE}=${token}`));
    expect(isNext(res)).toBe(true);
  });

  it('rejects expired sessions even when the signature is valid', async () => {
    const token = await signSessionToken('ses_expired', Date.now() - 1_000);
    const res = await middleware(request('/', `${SESSION_COOKIE}=${token}`));
    expect(res.status).toBe(307);
    expect(res.headers.get('location') ?? '').toContain('/login');
  });

  it('rejects tampered cookies', async () => {
    const token = await signSessionToken('ses_valid', Date.now() + 60_000);
    const forged = `${token.slice(0, -4)}0000`;
    const res = await middleware(request('/api/bootstrap', `${SESSION_COOKIE}=${forged}`));
    expect(res.status).toBe(401);
  });
});
