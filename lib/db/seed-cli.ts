import { getDatabase } from './client';
import { ensureSeeded } from './seed';

/**
 * Standalone seeding entry point: `npm run db:seed`.
 *
 * The server also auto-seeds on first boot, so this exists for CI/production
 * workflows that want to warm the database before the app starts.
 */
const result = ensureSeeded(getDatabase());

if (result) {
  console.log(`[seed] Created demo workspace ${result.organizationId}`);
  console.log(`[seed] Demo login: ${result.demoUserEmail} / ${result.demoUserPassword}`);
} else {
  console.log('[seed] Database already has data (or seeding is disabled) — nothing to do.');
}
