import { getDatabase } from './client';
import { ensureSeeded } from './seed';

/**
 * Standalone seeding entry point: `npm run db:seed`.
 *
 * The server also auto-seeds on first boot, so this exists for CI/production
 * workflows that want to warm the database before the app starts.
 */
async function main(): Promise<void> {
  const db = await getDatabase();
  const result = await ensureSeeded(db);

  if (result) {
    console.log(`[seed] Created demo workspace ${result.organizationId}`);
    console.log(`[seed] Demo login: ${result.demoUserEmail} / ${result.demoUserPassword}`);
  } else {
    console.log('[seed] Database already has data (or seeding is disabled) — nothing to do.');
  }
}

main().catch((err) => {
  console.error('[seed] Failed to seed database:', err);
  process.exitCode = 1;
});
