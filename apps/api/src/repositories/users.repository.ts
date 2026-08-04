import type { CreateUserInput, GlobalRole, User } from '@mp/shared';
import { ulid } from 'ulid';
import * as argon2 from 'argon2';
import { getDb } from '../db/connection.js';
import { mapUser, type UserRow } from './user.mapper.js';

export async function findUserById(id: string): Promise<User | null> {
  const row = await getDb()<UserRow>('users').where({ id }).first();
  return row ? mapUser(row) : null;
}

export async function findUserByUsernameOrEmail(
  value: string,
): Promise<(User & { passwordHash: string }) | null> {
  const row = await getDb()<UserRow>('users')
    .where({ username: value })
    .orWhere({ email: value })
    .first();
  if (!row) return null;
  return { ...mapUser(row), passwordHash: row.password_hash };
}

export async function listUsers(): Promise<User[]> {
  const rows = await getDb()<UserRow>('users').orderBy('created_at', 'asc');
  return rows.map(mapUser);
}

export async function createUser(input: CreateUserInput): Promise<User> {
  const id = `usr_${ulid()}`;
  const passwordHash = await argon2.hash(input.password);
  const globalRole: GlobalRole = input.globalRole ?? 'user';
  await getDb()('users').insert({
    id,
    username: input.username,
    email: input.email,
    password_hash: passwordHash,
    global_role: globalRole,
  });
  const user = await findUserById(id);
  if (!user) throw new Error('Failed to create user');
  return user;
}

export async function updateUser(
  id: string,
  patch: {
    username?: string;
    email?: string;
    password?: string;
    globalRole?: GlobalRole;
  },
): Promise<User | null> {
  const data: Record<string, string> = {};
  if (patch.username) data.username = patch.username;
  if (patch.email) data.email = patch.email;
  if (patch.globalRole) data.global_role = patch.globalRole;
  if (patch.password) data.password_hash = await argon2.hash(patch.password);
  if (Object.keys(data).length === 0) return findUserById(id);
  await getDb()('users').where({ id }).update(data);
  return findUserById(id);
}

export async function verifyPassword(
  hash: string,
  password: string,
): Promise<boolean> {
  return argon2.verify(hash, password);
}
