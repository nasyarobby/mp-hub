import type { Project, ProjectVersion, RestoreProjectResult } from '@mp/shared';
import { PROJECT_MD_FILENAME } from '@mp/shared';
import {
  findProjectById,
  updateProjectMeta,
} from '../repositories/projects.repository.js';
import { findVersion, insertVersion } from '../repositories/versions.repository.js';
import { publishRepo, readWorkingFile, restoreFilesFromTag } from './git-repo.js';
import { syncProjectMetaFromMarkdown } from './project-meta-sync.js';
import { withProjectLock } from './project-lock.js';

export async function restoreProjectVersion(input: {
  project: Project;
  version: number;
  userId: string;
  publish?: boolean;
  message?: string;
}): Promise<RestoreProjectResult> {
  const meta = await findVersion(input.project.id, input.version);
  if (!meta) {
    throw new Error('Version not found');
  }

  return withProjectLock(input.project.id, async () => {
    await restoreFilesFromTag(input.project.repoPath, meta.gitTag);
    const projectMd = await readWorkingFile(
      input.project.repoPath,
      PROJECT_MD_FILENAME,
    );
    await syncProjectMetaFromMarkdown(input.project.id, projectMd);
    if (!input.publish) {
      return { restoredVersion: input.version, published: null };
    }
    const published = await publishAfterRestore(
      input.project,
      input.userId,
      input.message ?? `Restore from ${meta.gitTag}`,
    );
    return { restoredVersion: input.version, published };
  });
}

async function publishAfterRestore(
  project: Project,
  userId: string,
  message: string,
): Promise<ProjectVersion> {
  const current = await findProjectById(project.id);
  const next = (current?.latestVersion ?? project.latestVersion) + 1;
  const { tag, sha } = await publishRepo({
    repoPath: project.repoPath,
    version: next,
    message,
  });
  const row = await insertVersion({
    projectId: project.id,
    version: next,
    gitTag: tag,
    commitSha: sha,
    publishedBy: userId,
    message,
  });
  await updateProjectMeta(project.id, { latestVersion: next });
  return row;
}
