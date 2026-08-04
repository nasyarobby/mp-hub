import type { ProjectRole } from './roles.types.js';

export type ProjectMember = {
  projectId: string;
  userId: string;
  role: ProjectRole;
  username?: string;
  email?: string;
};

export type AddProjectMemberInput = {
  userId: string;
  role: ProjectRole;
};

export type UpdateProjectMemberInput = {
  role: ProjectRole;
};
