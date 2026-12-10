import { NextRequest, NextResponse } from 'next/server';

/**
 * In-memory fixed-window rate limiter.
 *
 * Suitable for the current single-process deployment (SQLite is single-node
 * anyway). If the app is ever scaled to multiple instances, swap the Map for
 * a shared store (Redis/Upstash) — the call sites won't change.
 */

interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

/** Prevents unbounded growth when many distinct keys are seen. */
const MAX_TRACKED_KEYS = 5_000;

function sweep(now: number): void {
  if (buckets.size <= MAX_TRACKED_KEYS) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export interface RateLimitResult {
  ok: boolean;
  retryAfterSeconds: number;
}

/**
 * Records one hit against `key` and reports whether it is still under
 * `limit` within the sliding `windowMs`.
 */
export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
  now: number = Date.now()
): RateLimitResult {
  sweep(now);

  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { ok: true, retryAfterSeconds: 0 };
  }

  if (bucket.count >= limit) {
    return { ok: false, retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
  }

  bucket.count += 1;
  return { ok: true, retryAfterSeconds: 0 };
}

/** Best-effort client IP — the first hop of x-forwarded-for. */
export function clientIp(req: NextRequest): string {
  const forwarded = req.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return req.headers.get('x-real-ip') ?? 'local';
}

/** Standard 429 response with a Retry-After header. */
export function tooManyRequests(retryAfterSeconds: number): NextResponse {
  return NextResponse.json(
    { error: 'Too many requests. Please try again later.' },
    { status: 429, headers: { 'Retry-After': String(retryAfterSeconds) } }
  );
}

/**
 * Applies a limit and returns a ready-to-return 429 response when exceeded,
 * so call sites stay to one line:
 *
 *   const limited = enforceRateLimit(req, 'login', 20, 15 * 60_000);
 *   if (limited) return limited;
 */
export function enforceRateLimit(
  req: NextRequest,
  bucket: string,
  limit: number,
  windowMs: number
): NextResponse | null {
  const result = rateLimit(`${bucket}:${clientIp(req)}`, limit, windowMs);
  return result.ok ? null : tooManyRequests(result.retryAfterSeconds);
}

/** Clears every bucket — used by the test suite between cases. */
export function resetRateLimits(): void {
  buckets.clear();
}
