import type { Project, ProjectStatus } from '@mp/shared';

export type ProjectRow = {
  id: string;
  slug: string;
  title: string;
  status: ProjectStatus;
  repo_path: string;
  latest_version: number;
  created_by: string;
  created_at: Date | string;
  updated_at: Date | string;
};

export function mapProject(row: ProjectRow): Project {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    status: row.status,
    repoPath: row.repo_path,
    latestVersion: row.latest_version,
    createdBy: row.created_by,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}
