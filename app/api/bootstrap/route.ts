import { NextRequest, NextResponse } from 'next/server';
import { getAuth, unauthorized } from '@/lib/auth/guard';
import { getStore } from '@/lib/db/store';
import { readEnvironment, serverError } from '@/lib/api/validation';

/**
 * Single round-trip read for the dashboard.
 *
 * The client store used to import the database directly (which meant the
 * browser held its own copy of "the truth"). It now calls this endpoint, so
 * server and UI can never diverge.
 */
export async function GET(req: NextRequest) {
  try {
    const auth = await getAuth(req);
    if (!auth) return unauthorized();

    const environment = readEnvironment(req);
    const store = getStore(auth.organizationId, environment);

    return NextResponse.json({
      environment,
      organization: {
        id: auth.organizationId,
        name: auth.organizationName,
        role: auth.role,
      },
      merchant: store.getMerchant(),
      cases: store.getCases(),
      payments: store.getPayments(),
      customers: store.getCustomers(),
      policy: store.getPolicy(),
      strategyStats: store.getStrategyPerformance(),
      metrics: store.getMetrics(),
      explainability: {
        revenueAtRisk: store.getMetricExplainability('revenueAtRisk'),
        predictedRecoverable: store.getMetricExplainability('predictedRecoverable'),
        recoveryRate: store.getMetricExplainability('recoveryRate'),
        aiImpactRate: store.getMetricExplainability('aiImpactRate'),
      },
      auditLogs: store.getAuditLogs(200).logs,
    });
  } catch (err) {
    return serverError(err);
  }
}
