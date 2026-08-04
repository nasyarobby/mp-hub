import type { GlobalRole } from './roles.types.js';

export type User = {
  id: string;
  username: string;
  email: string;
  globalRole: GlobalRole;
  createdAt: string;
};

export type UserPublic = Omit<User, never>;

export type CreateUserInput = {
  username: string;
  email: string;
  password: string;
  globalRole?: GlobalRole;
};

export type UpdateUserInput = {
  username?: string;
  email?: string;
  password?: string;
  globalRole?: GlobalRole;
};
