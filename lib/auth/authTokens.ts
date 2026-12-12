import { createHash, randomBytes } from 'node:crypto';
import { and, eq, isNull } from 'drizzle-orm';
import { getDatabase } from '@/lib/db/client';
import * as schema from '@/lib/db/schema';

/**
 * Single-use, hashed auth tokens (password reset + email verification).
 *
 * The raw token only ever exists in the email we send; the database stores
 * its SHA-256. Consumption is a single UPDATE guarded by `used_at IS NULL`,
 * so concurrent replays can only ever win once.
 */

export type AuthTokenKind = 'PASSWORD_RESET' | 'EMAIL_VERIFY';

export const PASSWORD_RESET_TTL_MS = 30 * 60 * 1000; // 30 minutes
export const EMAIL_VERIFY_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

function nowIso(): string {
  return new Date().toISOString();
}

/** Creates a new token for the user, invalidating older unused ones of the same kind. */
export async function createAuthToken(
  userId: string,
  kind: AuthTokenKind,
  ttlMs: number
): Promise<{ token: string; expiresAt: string }> {
  const token = randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + ttlMs).toISOString();
  const db = await getDatabase();

  // One live token per user+kind keeps inboxes and the table tidy.
  await db
    .delete(schema.authTokens)
    .where(
      and(
        eq(schema.authTokens.userId, userId),
        eq(schema.authTokens.kind, kind),
        isNull(schema.authTokens.usedAt)
      )
    )
    .run();

  await db
    .insert(schema.authTokens)
    .values({
      id: `at_${randomBytes(12).toString('hex')}`,
      userId,
      kind,
      tokenHash: sha256(token),
      expiresAt,
      usedAt: null,
      createdAt: nowIso(),
    })
    .run();

  return { token, expiresAt };
}

/**
 * Atomically consumes a token. Returns the owning user id when the token
 * exists, is of the expected kind, is unexpired and unused — otherwise null.
 */
export async function consumeAuthToken(
  token: string,
  kind: AuthTokenKind
): Promise<string | null> {
  const db = await getDatabase();
  const hash = sha256(token);

  const row = await db
    .update(schema.authTokens)
    .set({ usedAt: nowIso() })
    .where(
      and(
        eq(schema.authTokens.tokenHash, hash),
        eq(schema.authTokens.kind, kind),
        isNull(schema.authTokens.usedAt)
      )
    )
    .returning({ userId: schema.authTokens.userId, expiresAt: schema.authTokens.expiresAt })
    .get();

  if (!row) return null;
  if (new Date(row.expiresAt).getTime() < Date.now()) return null; // expired after capture

  return row.userId;
}
