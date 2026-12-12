import path from 'node:path';
import { AsyncLocalStorage } from 'node:async_hooks';
import { createClient, type Client } from '@libsql/client';
import { drizzle, type LibSQLDatabase } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';
import * as schema from './schema';

export type AppDatabase = LibSQLDatabase<typeof schema>;

/**
 * Anything that can issue queries: the shared connection, or an open
 * transaction handle. Seed/scaffolding helpers accept this so they can run
 * either standalone or joined to a caller's transaction.
 */
type TxHandle = Parameters<Parameters<AppDatabase['transaction']>[0]>[0];
export type DbHandle = AppDatabase | TxHandle;

/**
 * Carries the active transaction through an async call chain.
 *
 * The old design used a synchronous depth counter on `globalThis`, which is
 * only safe because better-sqlite3 never yields. With an async driver two
 * concurrent requests could interleave and the second would wrongly join the
 * first one's transaction. AsyncLocalStorage scopes the handle to the actual
 * async continuation that opened it, so re-entrancy stays correct under
 * concurrency.
 *
 * Route handlers never touch this directly — `RecoveryStore.runInTransaction`
 * is the only writer.
 */
export const txStorage = new AsyncLocalStorage<DbHandle>();

/**
 * Single lazily-initialised connection shared across the process.
 *
 * Cached on `globalThis` so Next.js dev-mode HMR does not open a new
 * connection on every reload, and so every route handler in the same worker
 * sees the same connection. The cache holds a *promise* so concurrent first
 * requests share one initialisation (open + migrate) instead of racing.
 */
const globalForDb = globalThis as unknown as {
  __rrbClient?: Client;
  __rrbDatabase?: AppDatabase;
  __rrbReady?: Promise<AppDatabase>;
};

/**
 * Resolves the libsql connection target.
 *
 * - `TURSO_DATABASE_URL` / `DATABASE_URL`: hosted libsql (Turso) — used on
 *   Vercel and any serverless deployment where a local file would not persist.
 * - `DATABASE_PATH`: local SQLite file (development, tests, Docker volume).
 */
function resolveDatabaseTarget(): { url: string; authToken?: string } {
  const remote = process.env.TURSO_DATABASE_URL ?? process.env.DATABASE_URL;
  if (remote) {
    const authToken =
      process.env.TURSO_AUTH_TOKEN ?? process.env.DATABASE_AUTH_TOKEN ?? undefined;
    return authToken ? { url: remote, authToken } : { url: remote };
  }

  const configured =
    process.env.DATABASE_PATH ?? path.join(process.cwd(), 'data', 'recovery-brain.sqlite');
  if (configured.startsWith('file:') || configured.startsWith('libsql://') || configured.startsWith('http')) {
    return { url: configured };
  }
  // Normalise Windows backslashes so the value is a valid file: URL.
  return { url: `file:${configured.replace(/\\/g, '/')}` };
}

async function openDatabase(): Promise<AppDatabase> {
  const { url, authToken } = resolveDatabaseTarget();
  const client = createClient(authToken ? { url, authToken } : { url });

  const isLocalFile = url.startsWith('file:');
  if (isLocalFile) {
    await client.execute('PRAGMA journal_mode = WAL');
    await client.execute('PRAGMA foreign_keys = ON');
  } else {
    // Hosted engines manage their own journal; foreign keys are worth trying
    // but must not block startup if the proxy rejects pragmas.
    try {
      await client.execute('PRAGMA foreign_keys = ON');
    } catch {
      // Ignore — Turso enforces FKs itself on recent runtimes.
    }
  }

  const db = drizzle(client, { schema });

  // Applies pending SQL migrations from /drizzle. Safe to call on every boot:
  // drizzle tracks applied migrations in `__drizzle_migrations`.
  await migrate(db, { migrationsFolder: path.join(process.cwd(), 'drizzle') });

  globalForDb.__rrbClient = client;
  globalForDb.__rrbDatabase = db;
  return db;
}

/**
 * Returns the shared connection, opening and migrating it on first use.
 * Concurrent callers await the same initialisation promise.
 */
export function getDatabase(): Promise<AppDatabase> {
  if (!globalForDb.__rrbReady) {
    globalForDb.__rrbReady = openDatabase().catch((err) => {
      // Allow a retry on the next request instead of caching the failure.
      globalForDb.__rrbReady = undefined;
      throw err;
    });
  }
  return globalForDb.__rrbReady;
}

/**
 * Closes the shared connection and drops the cache so the next
 * `getDatabase()` call re-resolves the connection target.
 *
 * Used by the test suite to swap in a fresh database file, and available for
 * graceful shutdown in production.
 */
export function closeDatabase(): void {
  if (globalForDb.__rrbClient) {
    try {
      globalForDb.__rrbClient.close();
    } catch {
      // Already closed — nothing to do.
    }
  }
  globalForDb.__rrbClient = undefined;
  globalForDb.__rrbDatabase = undefined;
  globalForDb.__rrbReady = undefined;
}
