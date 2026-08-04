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

export type CreateProjectInput = {
  slug: string;
  title: string;
  status?: ProjectStatus;
};

export type UpdateProjectInput = {
  title?: string;
  status?: ProjectStatus;
};
