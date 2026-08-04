import { parseProjectMarkdown } from '@mp/shared';
import { updateProjectMeta } from '../repositories/projects.repository.js';

/** Mirror title/status from project.md frontmatter into the projects table. */
export async function syncProjectMetaFromMarkdown(
  projectId: string,
  content: string,
): Promise<void> {
  const doc = parseProjectMarkdown(content);
  const title = doc.title.trim();
  await updateProjectMeta(projectId, {
    ...(title ? { title } : {}),
    status: doc.status,
  });
}
