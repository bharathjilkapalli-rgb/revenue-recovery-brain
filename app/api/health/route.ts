import { NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db/client';

export const dynamic = 'force-dynamic';

/**
 * Liveness/readiness probe.
 *
 * Public by design (uptime monitors have no session cookie). Opening the
 * database also runs pending migrations, so a 200 means "schema is current",
 * not just "process is up".
 */
export async function GET() {
  try {
    await getDatabase();
    return NextResponse.json({ ok: true, ts: new Date().toISOString() });
  } catch {
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
