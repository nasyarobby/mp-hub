export type ProjectVersion = {
  id: string;
  projectId: string;
  version: number;
  gitTag: string;
  commitSha: string;
  publishedBy: string;
  publishedAt: string;
  message: string | null;
};

export type PublishProjectInput = {
  message?: string;
};

export type RestoreProjectInput = {
  version: number;
  /** If true, publish a new version after restoring draft files */
  publish?: boolean;
  message?: string;
};

export type ProjectVersionBundle = {
  version: ProjectVersion;
  projectMd: string;
  tasksMd: string;
};

export type RestoreProjectResult = {
  restoredVersion: number;
  published: ProjectVersion | null;
};
