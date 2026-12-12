import { NextRequest, NextResponse } from 'next/server';
import { asc, eq } from 'drizzle-orm';
import { getAuth } from '@/lib/auth/guard';
import { getDatabase } from '@/lib/db/client';
import * as schema from '@/lib/db/schema';
import { serverError } from '@/lib/api/validation';

/** Lists the caller's active sessions (device visibility + manual revocation). */
export async function GET(req: NextRequest) {
  try {
    const auth = await getAuth(req);
    if (!auth) {
      return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
    }

    const db = await getDatabase();
    const rows = await db
      .select({
        id: schema.sessions.id,
        createdAt: schema.sessions.createdAt,
        expiresAt: schema.sessions.expiresAt,
      })
      .from(schema.sessions)
      .where(eq(schema.sessions.userId, auth.userId))
      .orderBy(asc(schema.sessions.createdAt))
      .all();

    return NextResponse.json({ sessions: rows });
  } catch (err) {
    return serverError(err);
  }
}
