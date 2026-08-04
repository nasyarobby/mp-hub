import type { FastifyInstance } from 'fastify';
import type { TaskStatus } from '@mp/shared';
import { TASK_STATUSES, TASKS_MD_FILENAME } from '@mp/shared';
import { requireAuth } from '../auth/guards.js';
import { canViewProject } from '../auth/project-access.js';
import { findProjectById } from '../repositories/projects.repository.js';
import { findVersion } from '../repositories/versions.repository.js';
import { showFileAtTag } from '../services/git-repo.js';
import { parseTasksMarkdown } from '../services/tasks-parse.js';
import {
  getProjectTask,
  listProjectTasks,
} from '../services/tasks-service.js';

export function registerTaskReads(app: FastifyInstance): void {
  registerVersionedTasks(app);
  registerListAndGet(app);
}

function registerVersionedTasks(app: FastifyInstance): void {
  app.get<{ Params: { projectId: string; version: string } }>(
    '/versions/:version',
    async (request, reply) => {
      const user = requireAuth(request, reply);
      if (!user) return;
      const project = await findProjectById(request.params.projectId);
      if (!project) return reply.code(404).send({ error: 'Not found' });
      if (!(await canViewProject(user, project.id))) {
        return reply.code(403).send({ error: 'Forbidden' });
      }
      const meta = await findVersion(project.id, Number(request.params.version));
      if (!meta) return reply.code(404).send({ error: 'Version not found' });
      const md = await showFileAtTag(
        project.repoPath,
        meta.gitTag,
        TASKS_MD_FILENAME,
      );
      return { items: parseTasksMarkdown(md) };
    },
  );
}

function registerListAndGet(app: FastifyInstance): void {
  app.get<{
    Params: { projectId: string };
    Querystring: { status?: string };
  }>('/', async (request, reply) => {
    const user = requireAuth(request, reply);
    if (!user) return;
    const project = await findProjectById(request.params.projectId);
    if (!project) return reply.code(404).send({ error: 'Not found' });
    if (!(await canViewProject(user, project.id))) {
      return reply.code(403).send({ error: 'Forbidden' });
    }
    const status = parseStatusQuery(request.query.status);
    const items = await listProjectTasks(project.id, project.repoPath, status);
    return { items };
  });

  app.get<{ Params: { projectId: string; taskId: string } }>(
    '/:taskId',
    async (request, reply) => {
      const user = requireAuth(request, reply);
      if (!user) return;
      const project = await findProjectById(request.params.projectId);
      if (!project) return reply.code(404).send({ error: 'Not found' });
      if (!(await canViewProject(user, project.id))) {
        return reply.code(403).send({ error: 'Forbidden' });
      }
      const task = await getProjectTask(project.repoPath, request.params.taskId);
      if (!task) return reply.code(404).send({ error: 'Task not found' });
      return task;
    },
  );
}

function parseStatusQuery(value?: string): TaskStatus | undefined {
  if (!value) return undefined;
  if ((TASK_STATUSES as string[]).includes(value)) return value as TaskStatus;
  return undefined;
}
