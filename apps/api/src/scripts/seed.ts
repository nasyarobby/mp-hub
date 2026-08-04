import { ulid } from 'ulid';
import * as argon2 from 'argon2';
import { getDb, destroyDb } from '../db/connection.js';
import { env } from '../config/env.js';

async function main(): Promise<void> {
  const db = getDb();
  const existing = await db('users')
    .where({ username: env.adminUsername })
    .first();

  if (existing) {
    console.log('Admin already exists:', env.adminUsername);
    await destroyDb();
    return;
  }

  const id = `usr_${ulid()}`;
  const passwordHash = await argon2.hash(env.adminPassword);
  await db('users').insert({
    id,
    username: env.adminUsername,
    email: env.adminEmail,
    password_hash: passwordHash,
    global_role: 'admin',
  });

  await db('app_settings')
    .insert({ key: 'allow_self_register', value: 'false' })
    .onConflict('key')
    .ignore();

  console.log('Seeded admin:', env.adminUsername, env.adminEmail);
  await destroyDb();
}

main().catch(async (err) => {
  console.error(err);
  await destroyDb();
  process.exit(1);
});
