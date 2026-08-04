import type { FastifyPluginAsync } from 'fastify';
import { registerProjectCrud } from './projects.crud.js';
import { registerProjectMembers } from './projects.members.js';
import { registerProjectDocuments } from './projects.documents.js';
import { registerProjectRestore } from './projects.restore.js';

export const projectRoutes: FastifyPluginAsync = async (app) => {
  registerProjectCrud(app);
  registerProjectMembers(app);
  registerProjectDocuments(app);
  registerProjectRestore(app);
};
