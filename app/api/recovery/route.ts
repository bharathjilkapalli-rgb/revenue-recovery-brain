import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuth, unauthorized } from '@/lib/auth/guard';
import { getStore } from '@/lib/db/store';
import { readEnvironment, serverError } from '@/lib/api/validation';
import type { CaseStatus } from '@/types';

const querySchema = z.object({
  status: z.string().optional(),
  limit: z.coerce.number().int().min(1).max(500).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const auth = await getAuth(req);
    if (!auth) return unauthorized();

    const environment = readEnvironment(req);
    const params = new URL(req.url).searchParams;
    const parsed = querySchema.safeParse({
      status: params.get('status') ?? undefined,
      limit: params.get('limit') ?? undefined,
    });
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid query parameters.' }, { status: 400 });
    }

    const store = getStore(auth.organizationId, environment);
    const status =
      parsed.data.status && parsed.data.status !== 'ALL'
        ? (parsed.data.status as CaseStatus)
        : undefined;

    let cases = await store.getCases(status);
    if (parsed.data.limit) cases = cases.slice(0, parsed.data.limit);

    return NextResponse.json({
      environment,
      count: cases.length,
      cases,
    });
  } catch (err) {
    return serverError(err);
  }
}
