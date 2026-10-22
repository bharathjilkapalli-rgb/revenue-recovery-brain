import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db/store';
import { AppEnvironment } from '@/types';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const env = (searchParams.get('env') || db.getEnvironment()).toUpperCase() as AppEnvironment;

    const metrics = db.getMetrics(env);
    const explainability = {
      revenueAtRisk: db.getMetricExplainability('revenueAtRisk', env),
      predictedRecoverable: db.getMetricExplainability('predictedRecoverable', env),
      recoveryRate: db.getMetricExplainability('recoveryRate', env),
      aiImpactRate: db.getMetricExplainability('aiImpactRate', env),
    };

    return NextResponse.json({
      environment: env,
      metrics,
      explainability,
      timestamp: new Date().toISOString(),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
