import type { GlobalRole } from '@mp/shared';
import type { User } from '@mp/shared';

export type UserRow = {
  id: string;
  username: string;
  email: string;
  password_hash: string;
  global_role: GlobalRole;
  created_at: Date | string;
};

export function mapUser(row: UserRow): User {
  return {
    id: row.id,
    username: row.username,
    email: row.email,
    globalRole: row.global_role,
    createdAt: new Date(row.created_at).toISOString(),
  };
}
