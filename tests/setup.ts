import { cleanupDatabases } from './helpers/db';

/**
 * Preloaded into every test process (`node --import ./tests/setup.ts`).
 *
 * Sets a deterministic, isolated environment before any application module
 * reads env, and removes temp database files when the process exits.
 */
process.env.SESSION_SECRET = 'unit-test-session-secret-0123456789abcdef';
process.env.SEED_DEMO_DATA = 'false';
process.env.RAZORPAY_MODE = 'TEST';
process.env.ALLOW_INSECURE_WEBHOOKS = 'false';
delete process.env.RAZORPAY_WEBHOOK_SECRET;
delete process.env.DEFAULT_ORGANIZATION_ID;

process.on('exit', () => {
  cleanupDatabases();
});
