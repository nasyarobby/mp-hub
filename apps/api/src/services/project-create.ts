import type { CreateProjectInput, Project } from '@mp/shared';
import slugify from 'slug';
import { ulid } from 'ulid';
import { getDb } from '../db/connection.js';
import { addMember } from '../repositories/members.repository.js';
import {
  findProjectById,
  findProjectBySlug,
} from '../repositories/projects.repository.js';
import { initProjectRepo } from './git-repo.js';

export class ProjectSlugConflictError extends Error {
  constructor(slug: string) {
    super(`Slug already in use: ${slug}`);
    this.name = 'ProjectSlugConflictError';
  }
}

export class ProjectSlugInvalidError extends Error {
  constructor() {
    super('Could not derive a valid slug from title');
    this.name = 'ProjectSlugInvalidError';
  }
}

export function resolveProjectSlug(input: {
  title: string;
  slug?: string;
}): string {
  const raw = input.slug?.trim() || input.title;
  const resolved = slugify(raw);
  if (!resolved) throw new ProjectSlugInvalidError();
  return resolved;
}

export async function createProjectWithRepo(
  body: CreateProjectInput,
  userId: string,
): Promise<Project> {
  const resolvedSlug = resolveProjectSlug({
    title: body.title,
    slug: body.slug,
  });
  const existing = await findProjectBySlug(resolvedSlug);
  if (existing) throw new ProjectSlugConflictError(resolvedSlug);

  const id = `prj_${ulid()}`;
  const repoPath = await initProjectRepo({
    projectId: id,
    slug: resolvedSlug,
    title: body.title,
  });
  await getDb()('projects').insert({
    id,
    slug: resolvedSlug,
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
