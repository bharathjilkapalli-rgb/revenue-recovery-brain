import { defineConfig } from 'drizzle-kit';

const databasePath = process.env.DATABASE_PATH || './data/recovery-brain.sqlite';

export default defineConfig({
  schema: './lib/db/schema.ts',
  out: './drizzle',
  dialect: 'sqlite',
  dbCredentials: {
    url: databasePath,
  },
  verbose: true,
  strict: true,
});
