import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuth, unauthorized } from '@/lib/auth/guard';
import { getStore } from '@/lib/db/store';
import { parseBody, serverError } from '@/lib/api/validation';

const bodySchema = z.object({
  query: z.string().trim().min(1).max(500),
  environment: z.enum(['TEST', 'LIVE']).optional(),
});

export async function POST(req: NextRequest) {
  try {
    const auth = await getAuth(req);
    if (!auth) return unauthorized();

    const body = await parseBody(req, bodySchema);
    if (!body.ok) return body.response;

    // Query string wins over the body so the client can pin the environment
    // per request without rewriting payloads.
    const rawEnv =
      new URL(req.url).searchParams.get('env') ?? body.data.environment ?? 'TEST';
    const environment = rawEnv.toUpperCase() === 'LIVE' ? 'LIVE' : 'TEST';

    const store = getStore(auth.organizationId, environment);
    const metrics = await store.getMetrics();
    const cases = await store.getCases();
    const activeCases = cases.filter(
      (c) => c.status !== 'RECOVERED' && c.status !== 'NON_RECOVERABLE'
    );

    const query = body.data.query;
    const q = query.toLowerCase();
    let responseText = '';
    let structuredData: unknown = undefined;
    let quickActions: { label: string; action: string }[] = [];

    if (q.includes('why') && (q.includes('drop') || q.includes('decline') || q.includes('fall'))) {
      if (cases.length === 0) {
        responseText =
          'In Live Mode, no payment events have been recorded yet. Configure your Razorpay webhook endpoint to start analyzing payment drops in real time.';
      } else {
        const cardCases = cases.filter((c) => c.payment.failureReason === 'Card Expired');
        const insufficientCases = cases.filter(
          (c) => c.payment.failureReason === 'Insufficient Funds'
        );
        const bankCases = cases.filter(
          (c) => c.payment.failureReason === 'Temporary Bank Failure'
        );
        const sum = (list: typeof cases) => list.reduce((s, c) => s + c.payment.amount, 0);

        responseText = `Based on our database audit of **${cases.length} payment events**, we have identified **₹${metrics.revenueAtRisk.toLocaleString('en-IN')} in total revenue at risk**.\n\nThe primary failure causes are:\n- **${cardCases.length} Card Expiry Drops** (₹${sum(cardCases).toLocaleString('en-IN')})\n- **${insufficientCases.length} Liquidity Mismatches** (₹${sum(insufficientCases).toLocaleString('en-IN')})\n- **${bankCases.length} Switch Timeouts** (₹${sum(bankCases).toLocaleString('en-IN')})`;

        structuredData = {
          type: 'breakdown',
          title: 'Database-Backed Revenue Drop Breakdown',
          items: [
            { label: 'Card Expiry Failures', value: `${cardCases.length} cases`, badge: `₹${sum(cardCases).toLocaleString('en-IN')}` },
            { label: 'Insufficient Funds', value: `${insufficientCases.length} cases`, badge: `₹${sum(insufficientCases).toLocaleString('en-IN')}` },
            { label: 'Bank Switch Timeouts', value: `${bankCases.length} cases`, badge: `₹${sum(bankCases).toLocaleString('en-IN')}` },
          ],
        };

        quickActions = [
          { label: 'How much can we recover?', action: 'how_much' },
          { label: 'What do you recommend?', action: 'recommendations' },
        ];
      }
    } else if (q.includes('how much') || q.includes('recoverable') || q.includes('yield')) {
      if (activeCases.length === 0) {
        responseText = `Currently, there are **0 active recovery cases** in ${environment} Mode. Total recovered revenue settled: **₹${metrics.recoveredRevenue.toLocaleString('en-IN')}**.`;
      } else {
        responseText = `Based on the Prediction Agent's evaluation of **${activeCases.length} active recovery cases**, the probability-weighted recoverable revenue is **₹${metrics.predictedRecoverable.toLocaleString('en-IN')}** (out of ₹${metrics.revenueAtRisk.toLocaleString('en-IN')} total at risk).`;

        structuredData = {
          type: 'breakdown',
          title: 'Live Database Recovery Potential',
          items: [
            { label: 'Active Unrecovered Cases', value: `${activeCases.length} cases` },
            { label: 'Total Revenue at Risk', value: `₹${metrics.revenueAtRisk.toLocaleString('en-IN')}` },
            { label: 'AI-Predicted Recoverable', value: `₹${metrics.predictedRecoverable.toLocaleString('en-IN')}` },
            { label: 'Already Recovered & Settled', value: `₹${metrics.recoveredRevenue.toLocaleString('en-IN')}` },
          ],
        };

        quickActions = [
          { label: 'What do you recommend?', action: 'recommendations' },
          { label: 'Execute approved plan', action: 'execute_all' },
        ];
      }
    } else if (q.includes('recommend') || q.includes('plan') || q.includes('strategy')) {
      const upiLinkCount = activeCases.filter(
        (c) => c.strategy.recommendedAction === 'SEND_PAYMENT_LINK'
      ).length;
      const cardUpdateCount = activeCases.filter(
        (c) => c.strategy.recommendedAction === 'SUGGEST_ALTERNATE_PAYMENT_METHOD'
      ).length;
      const retryCount = activeCases.filter(
        (c) =>
          c.strategy.recommendedAction === 'SMART_RETRY_NOW' ||
          c.strategy.recommendedAction === 'RETRY_AT_OPTIMAL_TIME'
      ).length;
      const humanReviewCount = activeCases.filter(
        (c) => c.status === 'APPROVAL_REQUIRED'
      ).length;

      responseText = `Based on individual customer payment context, here is the recommended action breakdown for the **${activeCases.length} active cases**:`;

      structuredData = {
        type: 'strategy_list',
        title: 'Actionable Triage Recommendations',
        items: [
          { label: 'Conversational UPI Payment Links', value: `${upiLinkCount} accounts`, badge: 'High Yield' },
          { label: 'Card Method Replacement Links', value: `${cardUpdateCount} accounts`, badge: 'AutoPay Migration' },
          { label: 'Smart Gateway Retries', value: `${retryCount} accounts`, badge: 'Automated' },
          { label: 'Human Manager Sign-off Required', value: `${humanReviewCount} accounts`, badge: 'High Value' },
        ],
      };

      quickActions = [{ label: 'Execute approved plan now', action: 'execute_all' }];
    } else if (q.includes('execute') || q.includes('run') || q.includes('approve')) {
      const readyCases = activeCases.filter((c) => c.status === 'RECOVERY_READY');
      responseText = `The recovery plan has been validated against merchant guardrails.\n\n- **${activeCases.filter((c) => c.status === 'APPROVAL_REQUIRED').length} cases** require explicit human approval.\n- **${readyCases.length} approved cases** can be dispatched immediately.`;
    } else {
      responseText = `I am monitoring **${cases.length} payment records** in ${environment} Mode. Active unrecovered GMV: **₹${metrics.revenueAtRisk.toLocaleString('en-IN')}**. You can ask me to analyze failure distributions, evaluate churn scores, or propose batch recovery workflows.`;
      quickActions = [
        { label: 'Why did revenue drop today?', action: 'why_drop' },
        { label: 'How much can we recover?', action: 'how_much' },
      ];
    }

    return NextResponse.json({
      environment,
      query,
      answer: responseText,
      structuredData,
      quickActions,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    return serverError(err);
  }
}
