import type { FastifyPluginAsync } from 'fastify';
import { registerTaskReads } from './tasks.read.js';
import { registerTaskWrites } from './tasks.write.js';

export const taskRoutes: FastifyPluginAsync = async (app) => {
  registerTaskReads(app);
  registerTaskWrites(app);
};
