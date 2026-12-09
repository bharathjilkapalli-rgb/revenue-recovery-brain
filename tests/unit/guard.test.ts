import { describe, it } from 'node:test';
import { expect } from 'expect';
import { NextRequest } from 'next/server';
import { forbidden, getAuth, hasAtLeast, unauthorized } from '@/lib/auth/guard';
import type { AuthContext } from '@/lib/auth/session';
import type { Role } from '@/lib/auth/guard';

function ctx(role: Role): AuthContext {
  return {
    userId: 'usr_1',
    userName: 'Test User',
    userEmail: 'user@test.dev',
    organizationId: 'org_1',
    organizationName: 'Test Org',
    role,
  };
}

describe('hasAtLeast role hierarchy', () => {
  const matrix: Array<[Role, Role, boolean]> = [
    ['owner', 'viewer', true],
    ['owner', 'admin', true],
    ['admin', 'viewer', true],
    ['admin', 'admin', true],
    ['admin', 'owner', false],
    ['analyst', 'analyst', true],
    ['analyst', 'admin', false],
    ['viewer', 'viewer', true],
    ['viewer', 'analyst', false],
  ];

  for (const [role, required, allowed] of matrix) {
    it(`${role} vs required ${required} => ${allowed}`, () => {
      expect(hasAtLeast(ctx(role), required)).toBe(allowed);
    });
  }
});

describe('getAuth', () => {
  it('returns null when no session cookie is present', async () => {
    const req = new NextRequest('http://localhost/api/bootstrap');
    expect(await getAuth(req)).toBeNull();
  });

  it('returns null for a garbage cookie value', async () => {
    const req = new NextRequest('http://localhost/api/bootstrap', {
      headers: { cookie: 'rrb_session=not.a.valid.token' },
    });
    expect(await getAuth(req)).toBeNull();
  });
});

describe('error responses', () => {
  it('unauthorized returns 401 JSON', async () => {
    const res = unauthorized();
    expect(res.status).toBe(401);
    expect((await res.json()).error).toBe('Authentication required.');
  });

  it('forbidden returns 403 JSON with the custom message', async () => {
    const res = forbidden('Owners only.');
    expect(res.status).toBe(403);
    expect((await res.json()).error).toBe('Owners only.');
  });
});
