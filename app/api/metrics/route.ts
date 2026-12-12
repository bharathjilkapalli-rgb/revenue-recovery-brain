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
      metrics: await store.getMetrics(),
      explainability: {
        revenueAtRisk: await store.getMetricExplainability('revenueAtRisk'),
        predictedRecoverable: await store.getMetricExplainability('predictedRecoverable'),
        recoveryRate: await store.getMetricExplainability('recoveryRate'),
        aiImpactRate: await store.getMetricExplainability('aiImpactRate'),
      },
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return serverError(err);
  }
}
