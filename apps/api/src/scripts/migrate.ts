import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDb, destroyDb } from '../db/connection.js';
import '../config/env.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const migrationsDir = resolve(__dirname, '../../migrations');

async function main(): Promise<void> {
  const db = getDb();
  const [batch, migrations] = await db.migrate.latest({
    directory: migrationsDir,
    extension: 'ts',
    loadExtensions: ['.ts'],
  });
  console.log(`Migrated batch ${batch}:`, migrations);
  await destroyDb();
}

main().catch(async (err) => {
  console.error(err);
  await destroyDb();
  process.exit(1);
});
