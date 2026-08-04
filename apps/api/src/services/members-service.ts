import { removeMember } from '../repositories/members.repository.js';
import { findProjectById } from '../repositories/projects.repository.js';
import { removeAssigneeFromAllTasks } from './tasks-service.js';

export async function removeProjectMember(
  projectId: string,
  userId: string,
): Promise<void> {
  const project = await findProjectById(projectId);
  if (!project) throw new Error('Project not found');
  await removeAssigneeFromAllTasks(projectId, project.repoPath, userId);
  await removeMember(projectId, userId);
}
