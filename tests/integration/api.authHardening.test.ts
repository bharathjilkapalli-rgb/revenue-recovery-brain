import { beforeEach, describe, it } from 'node:test';
import { expect } from 'expect';
import { NextRequest, NextResponse } from 'next/server';
import { freshDatabase } from '../helpers/db';
import { POST as register } from '@/app/api/auth/register/route';
import { POST as login } from '@/app/api/auth/login/route';
import { POST as forgotPassword } from '@/app/api/auth/forgot-password/route';
import { POST as resetPassword } from '@/app/api/auth/reset-password/route';
import { POST as verifyEmail } from '@/app/api/auth/verify-email/route';
import { POST as resendVerification } from '@/app/api/auth/resend-verification/route';
import { GET as listSessions } from '@/app/api/auth/sessions/route';
import { DELETE as revokeSession } from '@/app/api/auth/sessions/[id]/route';
import { GET as me } from '@/app/api/auth/me/route';
import { resetRateLimits } from '@/lib/api/rateLimit';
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

function deleteRequest(path: string, cookie: string): NextRequest {
  return new NextRequest(`http://localhost${path}`, {
    method: 'DELETE',
    headers: { cookie },
  });
}

function sessionCookieFrom(res: NextResponse): string {
  const cookie = res.cookies.get(SESSION_COOKIE);
  expect(cookie?.value).toBeTruthy();
  return `${SESSION_COOKIE}=${cookie!.value}`;
}

function tokenFromLink(devLink: string): string {
  const token = new URL(devLink).searchParams.get('token');
  expect(token).toBeTruthy();
  return token!;
}

const REGISTRATION = {
  name: 'Grace Hopper',
  email: 'grace@example.com',
  password: 'Password123',
  organizationName: 'Compilers Inc',
};

describe('auth hardening', () => {
  beforeEach(() => {
    freshDatabase();
    resetRateLimits();
  });

  describe('password reset', () => {
    it('answers unknown and known addresses identically (no enumeration)', async () => {
      const unknown = await forgotPassword(
        jsonPost('/api/auth/forgot-password', { email: 'ghost@example.com' })
      );
      expect(unknown.status).toBe(200);
      const unknownBody = await unknown.json();
      expect(unknownBody.ok).toBe(true);
      expect(unknownBody.devLink).toBeUndefined();

      await register(jsonPost('/api/auth/register', REGISTRATION));
      const known = await forgotPassword(
        jsonPost('/api/auth/forgot-password', { email: REGISTRATION.email })
      );
      expect(known.status).toBe(200);
      const knownBody = await known.json();
      expect(knownBody.ok).toBe(true);
      expect(knownBody.devLink).toContain('/reset-password?token=');
    });

    it('completes the flow, swaps the password and evicts every session', async () => {
      const regRes = await register(jsonPost('/api/auth/register', REGISTRATION));
      const firstSession = sessionCookieFrom(regRes);
      const loginRes = await login(
        jsonPost('/api/auth/login', { email: REGISTRATION.email, password: REGISTRATION.password })
      );
      const secondSession = sessionCookieFrom(loginRes);

      const forgot = await forgotPassword(
        jsonPost('/api/auth/forgot-password', { email: REGISTRATION.email })
      );
      const token = tokenFromLink((await forgot.json()).devLink);

      const reset = await resetPassword(
        jsonPost('/api/auth/reset-password', { token, password: 'BrandNewPass1' })
      );
      expect(reset.status).toBe(200);
      expect((await reset.json()).ok).toBe(true);

      // A reset must evict attacker-held cookies.
      expect((await me(getRequest('/api/auth/me', firstSession))).status).toBe(401);
      expect((await me(getRequest('/api/auth/me', secondSession))).status).toBe(401);

      const oldPw = await login(
        jsonPost('/api/auth/login', { email: REGISTRATION.email, password: REGISTRATION.password })
      );
      expect(oldPw.status).toBe(401);
      const newPw = await login(
        jsonPost('/api/auth/login', { email: REGISTRATION.email, password: 'BrandNewPass1' })
      );
      expect(newPw.status).toBe(200);
    });

    it('consumes each reset token exactly once', async () => {
      await register(jsonPost('/api/auth/register', REGISTRATION));
      const forgot = await forgotPassword(
        jsonPost('/api/auth/forgot-password', { email: REGISTRATION.email })
      );
      const token = tokenFromLink((await forgot.json()).devLink);

      const first = await resetPassword(
        jsonPost('/api/auth/reset-password', { token, password: 'BrandNewPass1' })
      );
      expect(first.status).toBe(200);

      const replay = await resetPassword(
        jsonPost('/api/auth/reset-password', { token, password: 'ThirdTryPass1' })
      );
      expect(replay.status).toBe(400);
      expect((await replay.json()).error).toMatch(/invalid or has expired/);
    });

    it('rejects unknown tokens', async () => {
      const res = await resetPassword(
        jsonPost('/api/auth/reset-password', {
          token: 'a'.repeat(43),
          password: 'BrandNewPass1',
        })
      );
      expect(res.status).toBe(400);
    });
  });

  describe('email verification', () => {
    it('verifies via the emailed link and then reports already verified', async () => {
      const regRes = await register(jsonPost('/api/auth/register', REGISTRATION));
      const body = await regRes.json();
      expect(body.devLink).toContain('/verify-email?token=');
      const token = tokenFromLink(body.devLink);

      const verify = await verifyEmail(jsonPost('/api/auth/verify-email', { token }));
      expect(verify.status).toBe(200);
      expect((await verify.json()).ok).toBe(true);

      // A single-use token cannot be replayed.
      const replay = await verifyEmail(jsonPost('/api/auth/verify-email', { token }));
      expect(replay.status).toBe(400);

      const cookie = sessionCookieFrom(regRes);
      const resend = await resendVerification(
        jsonPost('/api/auth/resend-verification', {}, cookie)
      );
      expect((await resend.json()).alreadyVerified).toBe(true);
    });

    it('requires a session to resend', async () => {
      const res = await resendVerification(jsonPost('/api/auth/resend-verification', {}));
      expect(res.status).toBe(401);
    });
  });

  describe('session management', () => {
    it('lists the caller sessions and revokes them one by one', async () => {
      const regRes = await register(jsonPost('/api/auth/register', REGISTRATION));
      const first = sessionCookieFrom(regRes);
      const loginRes = await login(
        jsonPost('/api/auth/login', { email: REGISTRATION.email, password: REGISTRATION.password })
      );
      const second = sessionCookieFrom(loginRes);

      const list = await listSessions(getRequest('/api/auth/sessions', second));
      expect(list.status).toBe(200);
      const sessions = (await list.json()).sessions as Array<{ id: string }>;
      expect(sessions.length).toBe(2);

      // Revoke the *other* device; the current one keeps working.
      const other = sessions.find((s) => s.id)!.id;
      const revoke = await revokeSession(
        deleteRequest(`/api/auth/sessions/${other}`, second),
        { params: Promise.resolve({ id: other }) }
      );
      expect(revoke.status).toBe(200);

      expect((await me(getRequest('/api/auth/me', first))).status).toBe(401);
      expect((await me(getRequest('/api/auth/me', second))).status).toBe(200);
    });

    it('scopes revocation to the caller (foreign session → 404)', async () => {
      const regRes = await register(jsonPost('/api/auth/register', REGISTRATION));
      const cookie = sessionCookieFrom(regRes);

      const res = await revokeSession(
        deleteRequest('/api/auth/sessions/ses_does_not_exist', cookie),
        { params: Promise.resolve({ id: 'ses_does_not_exist' }) }
      );
      expect(res.status).toBe(404);
      // Still signed in — a miss must not kill the caller's own session.
      expect((await me(getRequest('/api/auth/me', cookie))).status).toBe(200);
    });
  });

  describe('rate limiting', () => {
    it('cuts off login brute force with 429 + Retry-After', async () => {
      let blocked: NextResponse | null = null;
      for (let i = 0; i < 21; i++) {
        const res = await login(
          jsonPost('/api/auth/login', {
            email: `probe${i}@example.com`,
            password: 'WrongPassword1',
          })
        );
        if (i < 20) expect(res.status).toBe(401); // under the limit: normal auth failure
        if (res.status === 429) blocked = res as NextResponse;
      }
      expect(blocked).not.toBeNull();
      expect(blocked!.headers.get('retry-after')).toBeTruthy();

      // A fresh window (simulated) lets requests through again.
      resetRateLimits();
      const after = await login(
        jsonPost('/api/auth/login', { email: 'probe@example.com', password: 'x' })
      );
      expect(after.status).toBe(401);
    });
  });
});
