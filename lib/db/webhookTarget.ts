import crypto from 'node:crypto';
import { getDatabase } from './client';
import { bootstrapOnce } from './bootstrap';
import * as schema from './schema';
import type { Organization } from './schema';

export interface WebhookTarget {
  organization: Organization;
  /** Secret the signature was validated against (empty for the dev bypass). */
  secret: string;
}

function verifySignature(rawBody: string, signature: string, secret: string): boolean {
  if (!signature || !secret) return false;
  try {
    const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
    if (expected.length !== signature.length) return false;
    return crypto.timingSafeEqual(Buffer.from(expected, 'utf8'), Buffer.from(signature, 'utf8'));
  } catch {
    return false;
  }
}

function fallbackOrganization(organizations: Organization[]): Organization | null {
  const configured = process.env.DEFAULT_ORGANIZATION_ID;
  if (configured) {
    return organizations.find((o) => o.id === configured) ?? null;
  }
  // Single-tenant deployments (the common case) resolve without configuration.
  return organizations.length === 1 ? organizations[0] : null;
}

/**
 * Maps an inbound Razorpay webhook to the organisation that owns it.
 *
 * Order of trust:
 *  1. the organisation's own stored webhook secret
 *  2. the process-level `RAZORPAY_WEBHOOK_SECRET` (single-tenant setup)
 *  3. an explicit `ALLOW_INSECURE_WEBHOOKS=true` dev escape hatch — never in LIVE
 *
 * Returns null when nothing matches, which the route turns into a 401.
 */
export async function resolveWebhookTarget(
  rawBody: string,
  signature: string
): Promise<WebhookTarget | null> {
  const db = await getDatabase();
  await bootstrapOnce(db);

  const organizations = await db.select().from(schema.organizations).all();

  for (const organization of organizations) {
    if (organization.razorpayWebhookSecret && verifySignature(rawBody, signature, organization.razorpayWebhookSecret)) {
      return { organization, secret: organization.razorpayWebhookSecret };
    }
  }

  const processSecret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (processSecret && verifySignature(rawBody, signature, processSecret)) {
    const target = fallbackOrganization(organizations);
    if (target) return { organization: target, secret: processSecret };
  }

  const isLive = (process.env.RAZORPAY_MODE || 'TEST').toUpperCase() === 'LIVE';
  if (!isLive && process.env.ALLOW_INSECURE_WEBHOOKS === 'true' && !signature) {
    const target = fallbackOrganization(organizations);
    if (target) {
      console.warn(
        '[webhooks] ALLOW_INSECURE_WEBHOOKS=true — accepting an unsigned webhook. Never enable this in production.'
      );
      return { organization: target, secret: '' };
    }
  }

  return null;
}
