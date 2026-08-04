export type ProjectStatus =
  | 'draft'
  | 'active'
  | 'on_hold'
  | 'done'
  | 'archived';

export type ProjectPriority = 'low' | 'medium' | 'high';

export type Project = {
  id: string;
  slug: string;
  title: string;
  status: ProjectStatus;
  repoPath: string;
  latestVersion: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
};

export type ProjectTaskCounts = {
  total: number;
  todo: number;
  doing: number;
  blocked: number;
  done: number;
};

export type ProjectListItem = Project & {
  taskCounts: ProjectTaskCounts;
};

export type CreateProjectInput = {
  title: string;
  slug?: string;
  status?: ProjectStatus;
};

export type UpdateProjectInput = {
  title?: string;
  status?: ProjectStatus;
};
