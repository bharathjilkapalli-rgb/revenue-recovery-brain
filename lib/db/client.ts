import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { drizzle, type BetterSQLite3Database } from 'drizzle-orm/better-sqlite3';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import * as schema from './schema';

export type AppDatabase = BetterSQLite3Database<typeof schema>;

/**
 * Single lazily-initialised connection shared across the process.
 *
 * Cached on `globalThis` so Next.js dev-mode HMR does not open a new file
 * handle on every reload, and so every route handler in the same worker sees
 * the same connection.
 */
const globalForDb = globalThis as unknown as {
  __rrbDatabase?: AppDatabase;
  __rrbSqlite?: import('better-sqlite3').Database;
};

function resolveDatabaseFile(): string {
  const configured = process.env.DATABASE_PATH;
  if (configured) return configured;
  return path.join(process.cwd(), 'data', 'recovery-brain.sqlite');
}

export function getDatabase(): AppDatabase {
  if (globalForDb.__rrbDatabase) return globalForDb.__rrbDatabase;

  const file = resolveDatabaseFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });

  const sqlite = new Database(file);
  sqlite.pragma('journal_mode = WAL');
  sqlite.pragma('foreign_keys = ON');

  const db = drizzle(sqlite, { schema });

  // Applies pending SQL migrations from /drizzle. Safe to call on every boot:
  // drizzle tracks applied migrations in `__drizzle_migrations`.
  migrate(db, { migrationsFolder: path.join(process.cwd(), 'drizzle') });

  globalForDb.__rrbDatabase = db;
  globalForDb.__rrbSqlite = sqlite;
  return db;
}

/**
 * Closes the shared connection and drops the cache so the next
 * `getDatabase()` call re-resolves `DATABASE_PATH`.
 *
 * Used by the test suite to swap in a fresh database file, and available for
 * graceful shutdown in production.
 */
export function closeDatabase(): void {
  if (globalForDb.__rrbSqlite) {
    try {
      globalForDb.__rrbSqlite.close();
    } catch {
      // Already closed — nothing to do.
    }
  }
  globalForDb.__rrbSqlite = undefined;
  globalForDb.__rrbDatabase = undefined;
}
