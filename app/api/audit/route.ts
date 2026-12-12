import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuth, unauthorized } from '@/lib/auth/guard';
import { getStore } from '@/lib/db/store';
import { createAuditLog } from '@/lib/db/audit';
import { parseBody, readEnvironment, serverError } from '@/lib/api/validation';

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuth(req);
    if (!auth) return unauthorized();

    const environment = readEnvironment(req);
    const limitRaw = new URL(req.url).searchParams.get('limit');
    const limit = limitRaw ? Math.min(500, Math.max(1, Number(limitRaw) || 500)) : 500;

    const store = getStore(auth.organizationId, environment);
    const { logs, total } = await store.getAuditLogs(limit);

    return NextResponse.json({
      environment,
      count: total,
      returned: logs.length,
      logs,
    });
  } catch (err) {
    return serverError(err);
  }
}

const createSchema = z.object({
  action: z.string().trim().min(1).max(80),
  resourceType: z.enum(['PAYMENT', 'RECOVERY_CASE', 'POLICY', 'WEBHOOK', 'PAYMENT_LINK', 'MERCHANT']),
  resourceId: z.string().trim().min(1).max(120),
  details: z.string().trim().min(1).max(500),
});

/** Records an audit entry on behalf of the signed-in operator. */
export async function POST(req: NextRequest) {
  try {
    const auth = await getAuth(req);
    if (!auth) return unauthorized();

    const body = await parseBody(req, createSchema);
    if (!body.ok) return body.response;

    const environment = readEnvironment(req);
    const store = getStore(auth.organizationId, environment);

    const log = createAuditLog(
      body.data.action,
      body.data.resourceType,
      body.data.resourceId,
      body.data.details,
      'MERCHANT_USER',
      auth.userId
    );
    await store.addAuditLog(log);

    return NextResponse.json({ ok: true, log });
  } catch (err) {
    return serverError(err);
  }
}
