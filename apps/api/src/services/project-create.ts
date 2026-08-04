import type { CreateProjectInput, Project } from '@mp/shared';
import { ulid } from 'ulid';
import { getDb } from '../db/connection.js';
import { addMember } from '../repositories/members.repository.js';
import { findProjectById } from '../repositories/projects.repository.js';
import { initProjectRepo } from './git-repo.js';

export async function createProjectWithRepo(
  body: CreateProjectInput,
  userId: string,
): Promise<Project> {
  const id = `prj_${ulid()}`;
  const repoPath = await initProjectRepo({
    projectId: id,
    slug: body.slug,
    title: body.title,
  });
  await getDb()('projects').insert({
    id,
    slug: body.slug,
    title: body.title,
    status: body.status ?? 'draft',
    repo_path: repoPath,
    latest_version: 0,
    created_by: userId,
  });
  await addMember(id, userId, 'staff');
  const project = await findProjectById(id);
  if (!project) throw new Error('Failed to create project');
  return project;
}
