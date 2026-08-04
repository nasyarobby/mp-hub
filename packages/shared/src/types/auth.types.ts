import type { GlobalRole } from './roles.types.js';
import type { User } from './user.types.js';

export type LoginInput = {
  usernameOrEmail: string;
  password: string;
};

export type SessionUser = Pick<User, 'id' | 'username' | 'email' | 'globalRole'>;

export type AuthMeResponse = {
  user: SessionUser;
};

export type LoginResponse = {
  user: SessionUser;
};

export type RequireGlobalRole = GlobalRole | GlobalRole[];
