import type { GlobalRole, ProjectRole } from '../types/roles.types.js';

export const GLOBAL_ROLES: GlobalRole[] = ['admin', 'manager', 'user'];

export const PROJECT_ROLES: ProjectRole[] = ['staff', 'member'];

export const GLOBAL_ROLE_RANK: Record<GlobalRole, number> = {
  user: 1,
  manager: 2,
  admin: 3,
};
