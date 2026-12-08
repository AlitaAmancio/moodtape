import { defineConfig } from 'drizzle-kit';

// drizzle-kit runs outside Nest, so it reads the root .env itself.
process.loadEnvFile('../.env');

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/database/schema.ts',
  out: './drizzle',
  dbCredentials: { url: process.env.DATABASE_URL! },
});
