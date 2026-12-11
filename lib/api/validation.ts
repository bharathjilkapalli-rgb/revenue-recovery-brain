import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { log } from '@/lib/log';
import type { AppEnvironment } from '@/types';

export const environmentSchema = z.enum(['TEST', 'LIVE']);

/**
 * Reads the `?env=` switcher from a request.
 * Unknown values fall back to TEST rather than throwing, so a stale client
 * cannot 500 the API.
 */
export function readEnvironment(
  req: NextRequest,
  fallback: AppEnvironment = 'TEST'
): AppEnvironment {
  const raw = new URL(req.url).searchParams.get('env');
  if (!raw) return fallback;
  const parsed = environmentSchema.safeParse(raw.toUpperCase());
  return parsed.success ? parsed.data : fallback;
}

export type ParsedBody<T> =
  | { ok: true; data: T }
  | { ok: false; response: NextResponse };

/**
 * Public origin of the current request, as the client sees it.
 *
 * Behind a proxy (Railway, nginx, Vercel) the app only sees the internal
 * host, so email links built from `nextUrl.origin` can point at a private
 * address like `http://0.0.0.0:3000`. Prefer the forwarded headers the
 * platform sets, fall back to Host, and only then to the parsed URL.
 */
export function requestOrigin(req: NextRequest): string {
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  if (host) {
    const proto = req.headers.get('x-forwarded-proto') ?? 'http';
    return `${proto}://${host}`;
  }
  return req.nextUrl.origin;
}

/** Validates a JSON request body against a Zod schema. */
export async function parseBody<S extends z.ZodTypeAny>(
  req: NextRequest,
  schema: S
): Promise<ParsedBody<z.infer<S>>> {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return {
      ok: false,
      response: NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 }),
    };
  }

  const result = schema.safeParse(json);
  if (!result.success) {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: 'Validation failed.',
          fields: result.error.flatten().fieldErrors,
        },
        { status: 400 }
      ),
    };
  }

  return { ok: true, data: result.data };
}

export function serverError(err: unknown): NextResponse {
  const message = err instanceof Error ? err.message : 'Internal Server Error';
  log.error('api.server_error', {
    message,
    stack: err instanceof Error ? err.stack : undefined,
  });
  // Full details go to the structured log; clients in production get a
  // generic body so internals never leak through an error response.
  const expose = process.env.NODE_ENV !== 'production';
  return NextResponse.json(
    { error: expose ? message : 'Internal Server Error.' },
    { status: 500 }
  );
}
