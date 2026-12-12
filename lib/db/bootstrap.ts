import type { AppDatabase } from './client';
import { ensureSeeded } from './seed';

const globalForSeed = globalThis as unknown as { __rrbSeedPromise?: Promise<void> };

async function runSeed(db: AppDatabase): Promise<void> {
  try {
    const result = await ensureSeeded(db);
    if (result?.seeded) {
      console.log(
        `\n  ✅ Demo workspace seeded.\n` +
          `     Sign in at /login\n` +
          `     Email:    ${result.demoUserEmail}\n` +
          `     Password: ${result.demoUserPassword}\n` +
          `     (set SEED_DEMO_DATA=false in production to disable)\n`
      );
    }
  } catch (err) {
    console.error('[db] demo seed failed:', err);
  }
}

/**
 * Runs the idempotent demo bootstrap once per process.
 *
 * Called by both the repository layer and the auth layer so that a freshly
 * created database is usable no matter which endpoint is hit first. The
 * result is cached as a promise: concurrent first requests await the same
 * seed instead of racing two of them.
 */
export function bootstrapOnce(db: AppDatabase): Promise<void> {
  if (!globalForSeed.__rrbSeedPromise) {
    globalForSeed.__rrbSeedPromise = runSeed(db);
  }
  return globalForSeed.__rrbSeedPromise;
}

/**
 * Clears the once-per-process bootstrap cache so the next `bootstrapOnce`
 * re-evaluates the (possibly new) database. Test suites need this when they
 * swap in a fresh file; production never calls it.
 */
export function resetBootstrapCache(): void {
  globalForSeed.__rrbSeedPromise = undefined;
}
