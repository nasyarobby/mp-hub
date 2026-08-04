import { config } from 'dotenv';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
config({ path: resolve(__dirname, '../../../../.env') });
config({ path: resolve(process.cwd(), '.env') });

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Missing env: ${name}`);
  }
  return value;
}

const apiRoot = resolve(__dirname, '../..');

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  host: process.env.HOST ?? '0.0.0.0',
  port: Number(process.env.PORT ?? 3000),
  databaseUrl: required(
    'DATABASE_URL',
    'postgres://mp:mp@localhost:5432/mp',
  ),
  sessionSecret: required(
    'SESSION_SECRET',
    'dev-session-secret-change-me-32chars',
  ),
  gitReposRoot: resolve(
    apiRoot,
    process.env.GIT_REPOS_ROOT ?? './data/repos',
  ),
  webDistPath: resolve(apiRoot, process.env.WEB_DIST_PATH ?? '../web/dist'),
  adminUsername: process.env.ADMIN_USERNAME ?? 'admin',
  adminEmail: process.env.ADMIN_EMAIL ?? 'admin@example.com',
  adminPassword: process.env.ADMIN_PASSWORD ?? 'admin123456',
};
