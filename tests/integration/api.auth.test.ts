import { beforeEach, describe, it } from 'node:test';
import { expect } from 'expect';
import { NextRequest, NextResponse } from 'next/server';
import { freshDatabase } from '../helpers/db';
import { POST as register } from '@/app/api/auth/register/route';
import { POST as login } from '@/app/api/auth/login/route';
import { POST as logout } from '@/app/api/auth/logout/route';
import { GET as me } from '@/app/api/auth/me/route';
import { SESSION_COOKIE } from '@/lib/auth/token';

function jsonPost(path: string, body: unknown, cookie?: string): NextRequest {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (cookie) headers.cookie = cookie;
  return new NextRequest(`http://localhost${path}`, {
    method: 'POST',
    headers,
    body: JSON.stringify(body),
  });
}

function getRequest(path: string, cookie?: string): NextRequest {
  const headers: Record<string, string> = {};
  if (cookie) headers.cookie = cookie;
  return new NextRequest(`http://localhost${path}`, { headers });
}

function sessionCookieFrom(res: NextResponse): string {
  const cookie = res.cookies.get(SESSION_COOKIE);
  expect(cookie?.value).toBeTruthy();
  return `${SESSION_COOKIE}=${cookie!.value}`;
}

const VALID_REGISTRATION = {
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  password: 'Password123',
  organizationName: 'Analytical Engines',
};

describe('auth API', () => {
  beforeEach(() => freshDatabase());

  it('register creates a session and returns the caller identity', async () => {
    const res = await register(jsonPost('/api/auth/register', VALID_REGISTRATION));
    expect(res.status).toBe(200);

    const body = await res.json();
    expect(body.ok).toBe(true);
    expect(body.role).toBe('owner');

    const cookie = sessionCookieFrom(res);
    const meRes = await me(getRequest('/api/auth/me', cookie));
    expect(meRes.status).toBe(200);
    const identity = await meRes.json();
    expect(identity.user.email).toBe('ada@example.com');
    expect(identity.organization.name).toBe('Analytical Engines');
    expect(identity.role).toBe('owner');
  });

  it('register returns 409 for a duplicate email', async () => {
    await register(jsonPost('/api/auth/register', VALID_REGISTRATION));
    const res = await register(
      jsonPost('/api/auth/register', { ...VALID_REGISTRATION, organizationName: 'Other' })
    );
    expect(res.status).toBe(409);
    expect((await res.json()).error).toMatch(/already exists/);
  });

  it('register validates the payload with field-level 400s', async () => {
    const res = await register(
      jsonPost('/api/auth/register', { ...VALID_REGISTRATION, password: 'short' })
    );
    expect(res.status).toBe(400);
    const body = await res.json();
    expect(body.error).toBe('Validation failed.');
    expect(Object.keys(body.fields)).toContain('password');
  });

  it('login succeeds with correct credentials and sets the cookie', async () => {
    await register(jsonPost('/api/auth/register', VALID_REGISTRATION));
    const res = await login(
      jsonPost('/api/auth/login', { email: 'ada@example.com', password: 'Password123' })
    );
    expect(res.status).toBe(200);
    expect((await res.json()).ok).toBe(true);
    expect(res.cookies.get(SESSION_COOKIE)?.value).toBeTruthy();
  });

  it('unknown email and wrong password return an identical 401 (no enumeration)', async () => {
    await register(jsonPost('/api/auth/register', VALID_REGISTRATION));

    const unknown = await login(
      jsonPost('/api/auth/login', { email: 'ghost@example.com', password: 'Password123' })
    );
    const wrongPw = await login(
      jsonPost('/api/auth/login', { email: 'ada@example.com', password: 'Nope12345' })
    );

    expect(unknown.status).toBe(401);
    expect(wrongPw.status).toBe(401);
    expect(await unknown.json()).toEqual(await wrongPw.json());
  });

  it('me rejects requests without a session', async () => {
    const res = await me(getRequest('/api/auth/me'));
    expect(res.status).toBe(401);
  });

  it('logout destroys the session so the old cookie stops working', async () => {
    await register(jsonPost('/api/auth/register', VALID_REGISTRATION));
    const loginRes = await login(
      jsonPost('/api/auth/login', { email: 'ada@example.com', password: 'Password123' })
    );
    const cookie = sessionCookieFrom(loginRes);

    expect((await me(getRequest('/api/auth/me', cookie))).status).toBe(200);

    const logoutRes = await logout(jsonPost('/api/auth/logout', {}, cookie));
    expect(logoutRes.status).toBe(200);
    expect((await logoutRes.json()).ok).toBe(true);

    // Server-side revocation: the same signed cookie is now dead.
    expect((await me(getRequest('/api/auth/me', cookie))).status).toBe(401);
  });

  it('a forged cookie is rejected', async () => {
    const res = await me(getRequest('/api/auth/me', 'rrb_session=forged.token.value'));
    expect(res.status).toBe(401);
  });
});
