import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { getDatabase } from '@/lib/db/client';
import * as schema from '@/lib/db/schema';
import { consumeAuthToken } from '@/lib/auth/authTokens';
import { enforceRateLimit } from '@/lib/api/rateLimit';
import { parseBody, serverError } from '@/lib/api/validation';
import { log } from '@/lib/log';

const verifySchema = z.object({ token: z.string().min(20).max(200) });

/** Consumes an EMAIL_VERIFY token and stamps the account as verified. */
export async function POST(req: NextRequest) {
  try {
    const limited = enforceRateLimit(req, 'auth:verify', 30, 15 * 60_000);
    if (limited) return limited;

    const body = await parseBody(req, verifySchema);
    if (!body.ok) return body.response;

    const userId = await consumeAuthToken(body.data.token, 'EMAIL_VERIFY');
    if (!userId) {
      return NextResponse.json(
        { error: 'This verification link is invalid or has expired.' },
        { status: 400 }
      );
    }

    const now = new Date().toISOString();
    const db = await getDatabase();
    await db
      .update(schema.users)
      .set({ emailVerifiedAt: now, updatedAt: now })
      .where(eq(schema.users.id, userId))
      .run();

    log.info('auth.email_verified', { userId });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
