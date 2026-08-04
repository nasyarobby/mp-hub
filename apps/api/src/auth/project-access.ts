import type { SessionUser } from '@mp/shared';
import { getMember } from '../repositories/members.repository.js';

export async function canViewProject(
  user: SessionUser,
  projectId: string,
): Promise<boolean> {
  if (user.globalRole === 'admin' || user.globalRole === 'manager') return true;
  const member = await getMember(projectId, user.id);
  return Boolean(member);
}

export async function canEditTasks(
  user: SessionUser,
  projectId: string,
): Promise<boolean> {
  if (user.globalRole === 'admin' || user.globalRole === 'manager') return true;
  const member = await getMember(projectId, user.id);
  return Boolean(member);
}

export async function canManageProject(
  user: SessionUser,
  projectId: string,
): Promise<boolean> {
  if (user.globalRole === 'admin' || user.globalRole === 'manager') return true;
  const member = await getMember(projectId, user.id);
  return member?.role === 'staff';
}

export async function canDeleteTask(
  user: SessionUser,
  projectId: string,
): Promise<boolean> {
  return canManageProject(user, projectId);
}
