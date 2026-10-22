import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/store';
import { AppEnvironment } from '@/types';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const env = (searchParams.get('env') || db.getEnvironment()).toUpperCase() as AppEnvironment;
    const status = searchParams.get('status');

    let cases = db.getCases(env);
    if (status && status !== 'ALL') {
      cases = cases.filter(c => c.status === status);
    }

    return NextResponse.json({
      environment: env,
      count: cases.length,
      cases,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
