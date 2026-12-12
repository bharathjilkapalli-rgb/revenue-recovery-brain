import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { closeDatabase, getDatabase, type AppDatabase } from '@/lib/db/client';
import { resetBootstrapCache } from '@/lib/db/bootstrap';
import { resetRateLimits } from '@/lib/api/rateLimit';
import * as schema from '@/lib/db/schema';

const baseDir = path.join(os.tmpdir(), 'rrb-tests');
fs.mkdirSync(baseDir, { recursive: true });
const createdFiles: string[] = [];

/**
 * Points `DATABASE_PATH` at a brand-new empty file and resets the process
 * caches (connection + bootstrap-once flag) and rate-limit buckets, so the
 * next repository call opens and migrates a pristine database and no test
 * inherits throttling from an earlier case.
 *
 * Call from `beforeEach`/`beforeAll` in every suite that touches data.
 */
export function freshDatabase(): void {
  closeDatabase();
  resetBootstrapCache();
  resetRateLimits();
  const file = path.join(baseDir, `db-${randomUUID()}.sqlite`);
  createdFiles.push(file);
  process.env.DATABASE_PATH = file;
}

/** Closes and unlinks every database file this test file created. */
export function cleanupDatabases(): void {
  closeDatabase();
  resetBootstrapCache();
  for (const file of createdFiles.splice(0)) {
    for (const suffix of ['', '-wal', '-shm']) {
      try {
        fs.unlinkSync(`${file}${suffix}`);
      } catch {
        // File never opened — nothing to remove.
      }
    }
  }
}

export async function db(): Promise<AppDatabase> {
  return getDatabase();
}

/** Inserts an organisation row directly (bypasses registration scaffolding). */
export async function insertOrganization(id: string, name: string): Promise<void> {
  const now = new Date().toISOString();
  await (await db())
    .insert(schema.organizations)
    .values({ id, name, slug: id, razorpayWebhookSecret: null, createdAt: now, updatedAt: now })
    .run();
}

/** Creates a user with the given role in the given organisation. */
export async function insertUserWithRole(params: {
  userId: string;
  email: string;
  organizationId: string;
  role: 'owner' | 'admin' | 'analyst' | 'viewer';
  passwordHash?: string;
}): Promise<void> {
  const now = new Date().toISOString();
  const database = await db();
  await database
    .insert(schema.users)
    .values({
      id: params.userId,
      email: params.email,
      name: params.userId,
      passwordHash: params.passwordHash ?? 'unused-test-hash',
      createdAt: now,
      updatedAt: now,
    })
    .run();
  await database
    .insert(schema.memberships)
    .values({
      id: `mem_${params.userId}`,
      userId: params.userId,
      organizationId: params.organizationId,
      role: params.role,
      createdAt: now,
    })
    .run();
}
