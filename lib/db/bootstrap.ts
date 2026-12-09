import type { AppDatabase } from './client';
import { ensureSeeded } from './seed';

const globalForSeed = globalThis as unknown as { __rrbSeeded?: boolean };

/**
 * Runs the idempotent demo bootstrap once per process.
 *
 * Called by both the repository layer and the auth layer so that a freshly
 * created database is usable no matter which endpoint is hit first.
 */
export function bootstrapOnce(db: AppDatabase): void {
  if (globalForSeed.__rrbSeeded) return;
  globalForSeed.__rrbSeeded = true;

  try {
    const result = ensureSeeded(db);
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
 * Clears the once-per-process bootstrap flag so the next `bootstrapOnce`
 * re-evaluates the (possibly new) database. Test suites need this when they
 * swap in a fresh file; production never calls it.
 */
export function resetBootstrapCache(): void {
  globalForSeed.__rrbSeeded = undefined;
}
