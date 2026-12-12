import { beforeEach, describe, it } from 'node:test';
import { expect } from 'expect';
import { eq } from 'drizzle-orm';
import { db, freshDatabase } from '../helpers/db';
import * as schema from '@/lib/db/schema';
import { ensureSeeded } from '@/lib/db/seed';
import { authenticate, AuthError, registerUser } from '@/lib/auth/session';

async function counts() {
  const database = await db();
  return {
    organizations: (await database.select().from(schema.organizations).all()).length,
    users: (await database.select().from(schema.users).all()).length,
    cases: (await database.select().from(schema.recoveryCases).all()).length,
    merchants: (await database.select().from(schema.merchants).all()).length,
    policies: (await database.select().from(schema.merchantPolicies).all()).length,
  };
}

describe('first-boot demo seed', () => {
  beforeEach(() => {
    freshDatabase();
    process.env.SEED_DEMO_DATA = 'false';
  });

  it('is disabled when SEED_DEMO_DATA=false', async () => {
    expect(await ensureSeeded(await db())).toBeNull();
    expect((await counts()).organizations).toBe(0);
  });

  it('creates the demo workspace exactly once (idempotent)', async () => {
    process.env.SEED_DEMO_DATA = 'true';

    const first = await ensureSeeded(await db());
    expect(first?.seeded).toBe(true);
    expect(first?.demoUserEmail).toBe('founder@recoverybrain.in');

    const afterFirst = await counts();
    expect(afterFirst.organizations).toBe(1);
    expect(afterFirst.cases).toBe(6);

    const second = await ensureSeeded(await db());
    expect(second).toBeNull();
    expect(await counts()).toEqual(afterFirst);
  });
});

describe('workspace registration', () => {
  beforeEach(() => {
    freshDatabase();
    process.env.SEED_DEMO_DATA = 'false';
  });

  it('creates the organisation, owner membership and connection rows', async () => {
    const result = await registerUser({
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'Password123',
      organizationName: 'Analytical Engines',
    });

    expect(result.role).toBe('owner');

    const memberships = await (await db())
      .select()
      .from(schema.memberships)
      .where(eq(schema.memberships.organizationId, result.organizationId))
      .all();
    expect(memberships.length).toBe(1);
    expect(memberships[0].role).toBe('owner');
    expect(memberships[0].userId).toBe(result.userId);

    // TEST + LIVE merchant rows and policy rows.
    expect((await counts()).merchants).toBe(2);
    expect((await counts()).policies).toBe(2);
  });

  it('gives every new workspace a TEST sandbox when seeding is enabled', async () => {
    process.env.SEED_DEMO_DATA = 'true';

    const result = await registerUser({
      name: 'Grace Hopper',
      email: 'grace@example.com',
      password: 'Password123',
      organizationName: 'Navy Compilers',
    });

    const cases = await (await db())
      .select()
      .from(schema.recoveryCases)
      .where(eq(schema.recoveryCases.organizationId, result.organizationId))
      .all();
    expect(cases.length).toBe(6);
    expect(cases.every((c) => c.environment === 'TEST')).toBe(true);
  });

  it('rejects a duplicate email with EMAIL_TAKEN', async () => {
    const input = {
      name: 'Ada Lovelace',
      email: 'ada@example.com',
      password: 'Password123',
      organizationName: 'Analytical Engines',
    };
    await registerUser(input);

    await expect(registerUser({ ...input, organizationName: 'Another Org' })).rejects.toMatchObject({
      name: 'AuthError',
      code: 'EMAIL_TAKEN',
    });
  });

  it('rejects weak passwords before touching the database', async () => {
    await expect(
      registerUser({
        name: 'Weak',
        email: 'weak@example.com',
        password: 'short',
        organizationName: 'Weak Org',
      })
    ).rejects.toMatchObject({ name: 'AuthError', code: 'WEAK_PASSWORD' });

    expect((await counts()).organizations).toBe(0);
  });

  it('authenticates case-insensitively and rejects wrong passwords', async () => {
    await registerUser({
      name: 'Ada Lovelace',
      email: 'Ada@Example.com',
      password: 'Password123',
      organizationName: 'Analytical Engines',
    });

    const ok = await authenticate('ada@example.com', 'Password123');
    expect(ok).not.toBeNull();
    expect(ok?.role).toBe('owner');

    expect(await authenticate('ada@example.com', 'WrongPassword1')).toBeNull();
    expect(await authenticate('nobody@example.com', 'Password123')).toBeNull();
  });

  it('surfaces AuthError (not a stack trace) for duplicate emails', async () => {
    const input = {
      name: 'Test',
      email: 'dup@example.com',
      password: 'Password123',
      organizationName: 'Dup Org',
    };
    await registerUser(input);
    let caught: unknown;
    try {
      await registerUser(input);
    } catch (err) {
      caught = err;
    }
    expect(caught).toBeInstanceOf(AuthError);
  });

  it('creates unique slugs for identically named organisations', async () => {
    const a = await registerUser({
      name: 'A',
      email: 'a@example.com',
      password: 'Password123',
      organizationName: 'Same Name',
    });
    const b = await registerUser({
      name: 'B',
      email: 'b@example.com',
      password: 'Password123',
      organizationName: 'Same Name',
    });

    const orgs = await (await db()).select().from(schema.organizations).all();
    const slugs = new Set(orgs.map((o) => o.slug));
    expect(slugs.size).toBe(orgs.length);
    expect(a.organizationId).not.toBe(b.organizationId);
  });
});
