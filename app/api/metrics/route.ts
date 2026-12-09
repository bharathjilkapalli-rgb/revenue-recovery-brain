import { NextRequest, NextResponse } from 'next/server';
import { getAuth, unauthorized } from '@/lib/auth/guard';
import { getStore } from '@/lib/db/store';
import { readEnvironment, serverError } from '@/lib/api/validation';

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuth(req);
    if (!auth) return unauthorized();

    const environment = readEnvironment(req);
    const store = getStore(auth.organizationId, environment);

    return NextResponse.json({
      environment,
      metrics: store.getMetrics(),
      explainability: {
        revenueAtRisk: store.getMetricExplainability('revenueAtRisk'),
        predictedRecoverable: store.getMetricExplainability('predictedRecoverable'),
        recoveryRate: store.getMetricExplainability('recoveryRate'),
        aiImpactRate: store.getMetricExplainability('aiImpactRate'),
      },
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return serverError(err);
  }
}
