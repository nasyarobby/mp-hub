import type { ProjectVersion } from '@mp/shared';
import { ulid } from 'ulid';
import { getDb } from '../db/connection.js';

type VersionRow = {
  id: string;
  project_id: string;
  version: number;
  git_tag: string;
  commit_sha: string;
  published_by: string;
  published_at: Date | string;
  message: string | null;
};

function mapVersion(row: VersionRow): ProjectVersion {
  return {
    id: row.id,
    projectId: row.project_id,
    version: row.version,
    gitTag: row.git_tag,
    commitSha: row.commit_sha,
    publishedBy: row.published_by,
    publishedAt: new Date(row.published_at).toISOString(),
    message: row.message,
  };
}

export async function listVersions(projectId: string): Promise<ProjectVersion[]> {
  const rows = await getDb()<VersionRow>('project_versions')
    .where({ project_id: projectId })
    .orderBy('version', 'desc');
  return rows.map(mapVersion);
}

export async function findVersion(
  projectId: string,
  version: number,
): Promise<ProjectVersion | null> {
  const row = await getDb()<VersionRow>('project_versions')
    .where({ project_id: projectId, version })
    .first();
  return row ? mapVersion(row) : null;
}

export async function insertVersion(input: {
  projectId: string;
  version: number;
  gitTag: string;
  commitSha: string;
  publishedBy: string;
  message: string | null;
}): Promise<ProjectVersion> {
  const id = `ver_${ulid()}`;
  await getDb()('project_versions').insert({
    id,
    project_id: input.projectId,
    version: input.version,
    git_tag: input.gitTag,
    commit_sha: input.commitSha,
    published_by: input.publishedBy,
    message: input.message,
  });
  const row = await findVersion(input.projectId, input.version);
  if (!row) throw new Error('Failed to insert version');
  return row;
}
