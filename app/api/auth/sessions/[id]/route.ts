import { NextRequest, NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { getAuth } from '@/lib/auth/guard';
import { getDatabase } from '@/lib/db/client';
import * as schema from '@/lib/db/schema';
import { serverError } from '@/lib/api/validation';
import { log } from '@/lib/log';

/**
 * Revokes one of the caller's own sessions. Scoped by user id, so a session
 * belonging to another account is a 404, never a 403 (no existence leak).
 * Revoking the current session simply logs that device out.
 */
export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await getAuth(req);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const { id } = await params;
    const db = await getDatabase();
    const result = await db
      .delete(schema.sessions)
      .where(and(eq(schema.sessions.id, id), eq(schema.sessions.userId, auth.userId)))
      .run();

    if (result.rowsAffected === 0) {
      return NextResponse.json({ error: 'Session not found.' }, { status: 404 });
    }

    log.info('auth.session_revoked', { userId: auth.userId, sessionId: id });
    return NextResponse.json({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
