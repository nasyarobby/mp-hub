import knex, { type Knex } from 'knex';
import { env } from '../config/env.js';

let db: Knex | null = null;

export function getDb(): Knex {
  if (!db) {
    db = knex({
      client: 'pg',
      connection: env.databaseUrl,
      pool: { min: 0, max: 10 },
    });
  }
  return db;
}

export async function destroyDb(): Promise<void> {
  if (db) {
    await db.destroy();
    db = null;
  }
}
