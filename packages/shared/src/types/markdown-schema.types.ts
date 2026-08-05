import type { ProjectPriority, ProjectStatus } from './project.types.js';

export type MarkdownSchemaVersion = 'mp/v1';

export type ProjectDocumentFrontmatter = {
  schema: MarkdownSchemaVersion;
  id: string;
  slug: string;
  title: string;
  status: ProjectStatus;
  priority: ProjectPriority;
  /** Date-only YYYY-MM-DD; used as default for new tasks. */
  startDate: string | null;
  /** Date-only YYYY-MM-DD; used as default for new tasks. */
  endDate: string | null;
  createdAt: string;
  updatedAt: string;
  labels: string[];
};

export type ProjectDocument = ProjectDocumentFrontmatter & {
  summary: string;
  goals: string[];
  plan: string;
  notes: string;
};

export type TasksDocumentFrontmatter = {
  schema: MarkdownSchemaVersion;
  projectId: string;
};
