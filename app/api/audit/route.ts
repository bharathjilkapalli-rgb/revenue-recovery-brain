import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/store';
import { AppEnvironment } from '@/types';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const env = (searchParams.get('env') || db.getEnvironment()).toUpperCase() as AppEnvironment;

    const logs = db.getAuditLogs(env);
    return NextResponse.json({
      environment: env,
      count: logs.length,
      logs,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
