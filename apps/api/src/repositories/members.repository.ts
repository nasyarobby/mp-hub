import type { ProjectMember, ProjectRole } from '@mp/shared';
import { getDb } from '../db/connection.js';

type MemberRow = {
  project_id: string;
  user_id: string;
  role: ProjectRole;
  username?: string;
  email?: string;
};

function mapMember(row: MemberRow): ProjectMember {
  return {
    projectId: row.project_id,
    userId: row.user_id,
    role: row.role,
    username: row.username,
    email: row.email,
  };
}

export async function listMembers(projectId: string): Promise<ProjectMember[]> {
  const rows = await getDb()<MemberRow>('project_members')
    .join('users', 'users.id', 'project_members.user_id')
    .where({ project_id: projectId })
    .select(
      'project_members.project_id',
      'project_members.user_id',
      'project_members.role',
      'users.username',
      'users.email',
    );
  return rows.map(mapMember);
}

export async function getMember(
  projectId: string,
  userId: string,
): Promise<ProjectMember | null> {
  const row = await getDb()<MemberRow>('project_members')
    .where({ project_id: projectId, user_id: userId })
    .first();
  return row ? mapMember(row) : null;
}

export async function addMember(
  projectId: string,
  userId: string,
  role: ProjectRole,
): Promise<void> {
  await getDb()('project_members').insert({
    project_id: projectId,
    user_id: userId,
    role,
  });
}

export async function updateMemberRole(
  projectId: string,
  userId: string,
  role: ProjectRole,
): Promise<void> {
  await getDb()('project_members')
    .where({ project_id: projectId, user_id: userId })
    .update({ role });
}

export async function removeMember(
  projectId: string,
  userId: string,
): Promise<void> {
  await getDb()('project_members')
    .where({ project_id: projectId, user_id: userId })
    .del();
}

export async function areAllMembers(
  projectId: string,
  userIds: string[],
): Promise<boolean> {
  if (userIds.length === 0) return true;
  const unique = [...new Set(userIds)];
  const rows = await getDb()('project_members')
    .where({ project_id: projectId })
    .whereIn('user_id', unique)
    .select('user_id');
  return rows.length === unique.length;
}
