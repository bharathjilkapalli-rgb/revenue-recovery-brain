import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { getDatabase } from '@/lib/db/client';
import * as schema from '@/lib/db/schema';
import { consumeAuthToken } from '@/lib/auth/authTokens';
import { hashPassword, isPasswordAcceptable } from '@/lib/auth/password';
import { enforceRateLimit } from '@/lib/api/rateLimit';
import { parseBody, serverError } from '@/lib/api/validation';
import { log } from '@/lib/log';

const resetSchema = z.object({
  token: z.string().min(20).max(200),
  password: z.string().min(8).max(128),
});

/**
 * Step 2 of password recovery.
 *
 * Consumes the single-use token, sets the new hash, and revokes every
 * existing session for the account — a reset must evict any attacker who
 * may already hold a live cookie.
 */
export async function POST(req: NextRequest) {
  try {
    const limited = enforceRateLimit(req, 'auth:reset', 30, 15 * 60_000);
    if (limited) return limited;

    const body = await parseBody(req, resetSchema);
    if (!body.ok) return body.response;

    if (!isPasswordAcceptable(body.data.password)) {
      return NextResponse.json(
        { error: 'Password must be between 8 and 128 characters.' },
        { status: 400 }
      );
    }

    const userId = await consumeAuthToken(body.data.token, 'PASSWORD_RESET');
    if (!userId) {
      return NextResponse.json(
        { error: 'This reset link is invalid or has expired.' },
        { status: 400 }
      );
    }

    const db = await getDatabase();
    const now = new Date().toISOString();
    await db
      .update(schema.users)
      .set({ passwordHash: hashPassword(body.data.password), updatedAt: now })
      .where(eq(schema.users.id, userId))
      .run();

    // Evict every session — the account is under recovery.
    const revoked = await db
      .delete(schema.sessions)
      .where(eq(schema.sessions.userId, userId))
      .run();

    log.info('auth.password_reset_completed', { userId, revokedSessions: revoked.rowsAffected });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
