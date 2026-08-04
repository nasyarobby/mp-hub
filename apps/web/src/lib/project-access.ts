import type { ProjectMember, SessionUser } from '@mp/shared';

export function canManageProject(
  user: SessionUser | null | undefined,
  members: ProjectMember[],
): boolean {
  if (!user) return false;
  if (user.globalRole === 'admin' || user.globalRole === 'manager') return true;
  return members.some((m) => m.userId === user.id && m.role === 'staff');
}
