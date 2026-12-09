import { describe, it } from 'node:test';
import { expect } from 'expect';
import {
  SESSION_COOKIE,
  SESSION_TTL_MS,
  getSessionSecret,
  sha256Hex,
  signSessionToken,
  verifySessionToken,
} from '@/lib/auth/token';

describe('session tokens', () => {
  it('round-trips valid claims', async () => {
    const expiresAt = Date.now() + 60_000;
    const token = await signSessionToken('ses_abc', expiresAt);
    expect(await verifySessionToken(token)).toEqual({ sessionId: 'ses_abc', expiresAt });
  });

  it('has a stable cookie name and 7-day TTL', () => {
    expect(SESSION_COOKIE).toBe('rrb_session');
    expect(SESSION_TTL_MS).toBe(7 * 24 * 60 * 60 * 1000);
  });

  it('rejects a tampered session id', async () => {
    const token = await signSessionToken('ses_abc', Date.now() + 60_000);
    const [, expiresAt, signature] = token.split('.');
    const forged = `ses_intruder.${expiresAt}.${signature}`;
    expect(await verifySessionToken(forged)).toBeNull();
  });

  it('rejects a tampered expiry', async () => {
    const token = await signSessionToken('ses_abc', Date.now() + 60_000);
    const [sessionId, , signature] = token.split('.');
    const forged = `${sessionId}.${Date.now() + 999_999_999}.${signature}`;
    expect(await verifySessionToken(forged)).toBeNull();
  });

  it('rejects a tampered signature', async () => {
    const token = await signSessionToken('ses_abc', Date.now() + 60_000);
    const [sessionId, expiresAt] = token.split('.');
    expect(await verifySessionToken(`${sessionId}.${expiresAt}.deadbeef`)).toBeNull();
  });

  it('rejects expired tokens', async () => {
    const token = await signSessionToken('ses_old', Date.now() - 1_000);
    expect(await verifySessionToken(token)).toBeNull();
  });

  it('rejects malformed tokens', async () => {
    for (const bad of ['', 'x', 'x.y', 'x.y.z.w', '..', 'a.b.not-hex-at-all']) {
      expect(await verifySessionToken(bad)).toBeNull();
    }
  });

  it('rejects tokens signed with a different secret', async () => {
    const original = process.env.SESSION_SECRET;
    try {
      const token = await signSessionToken('ses_abc', Date.now() + 60_000);
      process.env.SESSION_SECRET = 'a-completely-different-32-char-secret!!';
      expect(await verifySessionToken(token)).toBeNull();
    } finally {
      process.env.SESSION_SECRET = original;
    }
  });

  it('refuses to run without a secret in production', () => {
    const originalSecret = process.env.SESSION_SECRET;
    const env = process.env as Record<string, string | undefined>;
    const originalEnv = env.NODE_ENV;
    try {
      delete process.env.SESSION_SECRET;
      env.NODE_ENV = 'production';
      expect(() => getSessionSecret()).toThrow(/SESSION_SECRET/);
    } finally {
      process.env.SESSION_SECRET = originalSecret;
      env.NODE_ENV = originalEnv;
    }
  });
});

describe('sha256Hex', () => {
  it('matches known test vectors', async () => {
    expect(await sha256Hex('')).toBe(
      'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
    );
    expect(await sha256Hex('abc')).toBe(
      'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
    );
  });
});
