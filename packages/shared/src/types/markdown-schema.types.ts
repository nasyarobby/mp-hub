export type MarkdownSchemaVersion = 'mp/v1';

export type ProjectDocumentFrontmatter = {
  schema: MarkdownSchemaVersion;
  id: string;
  slug: string;
  title: string;
  status: string;
  priority?: string;
  createdAt?: string;
  updatedAt?: string;
  labels?: string[];
};

export type TasksDocumentFrontmatter = {
  schema: MarkdownSchemaVersion;
  projectId: string;
};
