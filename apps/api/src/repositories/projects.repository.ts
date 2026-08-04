import type { CreateProjectInput, Project, ProjectStatus } from '@mp/shared';
import { ulid } from 'ulid';
import { getDb } from '../db/connection.js';
import { mapProject, type ProjectRow } from './project.mapper.js';

export async function findProjectById(id: string): Promise<Project | null> {
  const row = await getDb()<ProjectRow>('projects').where({ id }).first();
  return row ? mapProject(row) : null;
}

export async function findProjectBySlug(slug: string): Promise<Project | null> {
  const row = await getDb()<ProjectRow>('projects').where({ slug }).first();
  return row ? mapProject(row) : null;
}

export async function listProjects(): Promise<Project[]> {
  const rows = await getDb()<ProjectRow>('projects').orderBy('updated_at', 'desc');
  return rows.map(mapProject);
}

export async function listProjectsForUser(userId: string): Promise<Project[]> {
  const rows = await getDb()<ProjectRow>('projects')
    .join('project_members', 'projects.id', 'project_members.project_id')
    .where('project_members.user_id', userId)
    .select('projects.*')
    .orderBy('projects.updated_at', 'desc');
  return rows.map(mapProject);
}

export async function insertProject(input: {
  slug: string;
  title: string;
  status: ProjectStatus;
  repoPath: string;
  createdBy: string;
}): Promise<Project> {
  const id = `prj_${ulid()}`;
  await getDb()('projects').insert({
    id,
    slug: input.slug,
    title: input.title,
    status: input.status,
    repo_path: input.repoPath,
    latest_version: 0,
    created_by: input.createdBy,
  });
  const project = await findProjectById(id);
  if (!project) throw new Error('Failed to create project');
  return project;
}

export async function updateProjectMeta(
  id: string,
  patch: { title?: string; status?: ProjectStatus; latestVersion?: number },
): Promise<Project | null> {
  const data: Record<string, string | number> = {
    updated_at: new Date().toISOString(),
  };
  if (patch.title) data.title = patch.title;
  if (patch.status) data.status = patch.status;
  if (patch.latestVersion !== undefined) data.latest_version = patch.latestVersion;
  await getDb()('projects').where({ id }).update(data);
  return findProjectById(id);
}

export async function createProjectRecord(
  input: CreateProjectInput & { slug: string },
  createdBy: string,
  repoPath: string,
): Promise<Project> {
  return insertProject({
    slug: input.slug,
    title: input.title,
    status: input.status ?? 'draft',
    repoPath,
    createdBy,
  });
}
