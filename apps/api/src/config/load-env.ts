import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

/**
 * Loads `.env` before any other application module is evaluated. Must be the first import in
 * main.ts: `lib/auth.ts` reads process.env at import time, which happens before
 * ConfigModule.forRoot() would load the same file. Variables already set are never overridden.
 */
const envFile = resolve(process.cwd(), '.env');

if (existsSync(envFile)) {
  process.loadEnvFile(envFile);
}
