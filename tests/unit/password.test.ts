import { describe, it } from 'node:test';
import { expect } from 'expect';
import { hashPassword, isPasswordAcceptable, verifyPassword } from '@/lib/auth/password';

describe('password hashing', () => {
  it('verifies a correct password against its hash', () => {
    const hash = hashPassword('Demo@1234');
    expect(hash).not.toBe('Demo@1234');
    expect(verifyPassword('Demo@1234', hash)).toBe(true);
  });

  it('rejects a wrong password', () => {
    const hash = hashPassword('Demo@1234');
    expect(verifyPassword('Demo@1235', hash)).toBe(false);
    expect(verifyPassword('', hash)).toBe(false);
  });

  it('produces a unique salt per hash', () => {
    expect(hashPassword('same-password')).not.toBe(hashPassword('same-password'));
  });

  it('returns false for a corrupt hash instead of throwing', () => {
    expect(verifyPassword('anything', 'not-a-bcrypt-hash')).toBe(false);
  });
});

describe('password policy', () => {
  it('accepts passwords of 8–128 characters', () => {
    expect(isPasswordAcceptable('Password1')).toBe(true);
    expect(isPasswordAcceptable('a'.repeat(8))).toBe(true);
    expect(isPasswordAcceptable('a'.repeat(128))).toBe(true);
  });

  it('rejects passwords outside that range', () => {
    expect(isPasswordAcceptable('short1')).toBe(false);
    expect(isPasswordAcceptable('a'.repeat(129))).toBe(false);
    expect(isPasswordAcceptable('')).toBe(false);
  });
});
