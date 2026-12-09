import { randomUUID } from 'node:crypto';
import { and, eq } from 'drizzle-orm';
import { getDatabase } from '@/lib/db/client';
import { bootstrapOnce } from '@/lib/db/bootstrap';
import { createWorkspaceScaffolding } from '@/lib/db/seed';
import * as schema from '@/lib/db/schema';
import type { MemberRole } from '@/lib/db/schema';
import { hashPassword, isPasswordAcceptable, verifyPassword } from './password';
import {
  SESSION_TTL_MS,
  sha256Hex,
  signSessionToken,
  type SessionClaims,
} from './token';

/** Everything a request handler is allowed to know about the caller. */
export interface AuthContext {
  userId: string;
  userName: string;
  userEmail: string;
  organizationId: string;
  organizationName: string;
  role: MemberRole;
}

export class AuthError extends Error {
  constructor(
    message: string,
    readonly code: 'EMAIL_TAKEN' | 'INVALID_CREDENTIALS' | 'WEAK_PASSWORD' | 'NO_MEMBERSHIP'
  ) {
    super(message);
    this.name = 'AuthError';
  }
}

function nowIso(): string {
  return new Date().toISOString();
}

// ---------------------------------------------------------------------------
// Session lifecycle
// ---------------------------------------------------------------------------

export async function createSession(
  userId: string,
  organizationId: string
): Promise<{ token: string; expiresAt: number }> {
  const db = getDatabase();
  bootstrapOnce(db);

  const sessionId = `ses_${randomUUID().replace(/-/g, '')}`;
  const expiresAt = Date.now() + SESSION_TTL_MS;
  const token = await signSessionToken(sessionId, expiresAt);

  db.insert(schema.sessions)
    .values({
      id: sessionId,
      tokenHash: await sha256Hex(token),
      userId,
      organizationId,
      expiresAt: new Date(expiresAt).toISOString(),
      createdAt: nowIso(),
    })
    .run();

  return { token, expiresAt };
}

/**
 * Resolves a cookie value to the caller's identity.
 *
 * Signature and expiry are verified first (cheap, no DB), then the session row
 * is loaded so revoked sessions and removed memberships take effect immediately.
 */
export async function loadSession(
  token: string,
  claims: SessionClaims
): Promise<AuthContext | null> {
  const db = getDatabase();
  bootstrapOnce(db);

  const session = db
    .select()
    .from(schema.sessions)
    .where(eq(schema.sessions.tokenHash, await sha256Hex(token)))
    .limit(1)
    .all()[0];

  if (!session) return null;
  if (session.id !== claims.sessionId) return null;
  if (new Date(session.expiresAt).getTime() <= Date.now()) return null;

  const user = db
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, session.userId))
    .limit(1)
    .all()[0];
  if (!user) return null;

  const membership = db
    .select()
    .from(schema.memberships)
    .where(
      and(
        eq(schema.memberships.userId, session.userId),
        eq(schema.memberships.organizationId, session.organizationId)
      )
    )
    .limit(1)
    .all()[0];
  if (!membership) return null;

  const organization = db
    .select()
    .from(schema.organizations)
    .where(eq(schema.organizations.id, session.organizationId))
    .limit(1)
    .all()[0];
  if (!organization) return null;

  return {
    userId: user.id,
    userName: user.name,
    userEmail: user.email,
    organizationId: organization.id,
    organizationName: organization.name,
    role: membership.role,
  };
}

export async function destroySession(token: string): Promise<void> {
  const db = getDatabase();
  const tokenHash = await sha256Hex(token);
  db.delete(schema.sessions)
    .where(eq(schema.sessions.tokenHash, tokenHash))
    .run();
}

// ---------------------------------------------------------------------------
// Credentials
// ---------------------------------------------------------------------------

export async function authenticate(
  email: string,
  password: string
): Promise<{ userId: string; organizationId: string; role: MemberRole } | null> {
  const db = getDatabase();
  bootstrapOnce(db);

  const user = db
    .select()
    .from(schema.users)
    .where(eq(schema.users.email, email.trim().toLowerCase()))
    .limit(1)
    .all()[0];

  if (!user || !verifyPassword(password, user.passwordHash)) return null;

  const membership = db
    .select()
    .from(schema.memberships)
    .where(eq(schema.memberships.userId, user.id))
    .limit(1)
    .all()[0];

  if (!membership) return null;

  return {
    userId: user.id,
    organizationId: membership.organizationId,
    role: membership.role,
  };
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
  organizationName: string;
}

/** Creates the organisation, its owner and their Razorpay connection rows. */
export async function registerUser(
  input: RegisterInput
): Promise<{ userId: string; organizationId: string; role: MemberRole }> {
  const db = getDatabase();
  bootstrapOnce(db);

  const email = input.email.trim().toLowerCase();
  if (!isPasswordAcceptable(input.password)) {
    throw new AuthError('Password must be between 8 and 128 characters.', 'WEAK_PASSWORD');
  }

  const existing = db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(eq(schema.users.email, email))
    .limit(1)
    .all()[0];
  if (existing) {
    throw new AuthError('An account with this email already exists.', 'EMAIL_TAKEN');
  }

  const now = nowIso();
  const userId = `usr_${randomUUID().replace(/-/g, '')}`;
  const organizationId = `org_${randomUUID().replace(/-/g, '')}`;
  const slug = uniqueSlug(input.organizationName);

  db.transaction(() => {
    db.insert(schema.organizations)
      .values({
        id: organizationId,
        name: input.organizationName.trim() || 'My Workspace',
        slug,
        razorpayWebhookSecret: null,
        createdAt: now,
        updatedAt: now,
      })
      .run();

    db.insert(schema.users)
      .values({
        id: userId,
        email,
        name: input.name.trim() || 'Owner',
        passwordHash: hashPassword(input.password),
        createdAt: now,
        updatedAt: now,
      })
      .run();

    db.insert(schema.memberships)
      .values({
        id: `mem_${randomUUID().replace(/-/g, '')}`,
        userId,
        organizationId,
        role: 'owner',
        createdAt: now,
      })
      .run();

    // Merchant rows, guardrail policy and the TEST sandbox dataset.
    createWorkspaceScaffolding(
      db,
      organizationId,
      input.organizationName.trim() || 'My Workspace'
    );
  });

  return { userId, organizationId, role: 'owner' };
}

function uniqueSlug(name: string): string {
  const db = getDatabase();
  const base =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40) || 'workspace';

  let candidate = base;
  for (let attempt = 0; attempt < 25; attempt += 1) {
    const taken = db
      .select({ id: schema.organizations.id })
      .from(schema.organizations)
      .where(eq(schema.organizations.slug, candidate))
      .limit(1)
      .all()[0];
    if (!taken) return candidate;
    candidate = `${base}-${randomUUID().slice(0, 6)}`;
  }
  return `${base}-${Date.now()}`;
}
