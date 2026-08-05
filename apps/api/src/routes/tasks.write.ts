import type { FastifyInstance } from 'fastify';
import type {
  CreateTaskInput,
  ReorderTasksInput,
  TaskStatus,
  UpdateTaskInput,
} from '@mp/shared';
import { TASK_STATUSES } from '@mp/shared';
import { requireAuth } from '../auth/guards.js';
import { canDeleteTask, canEditTasks } from '../auth/project-access.js';
import { findProjectById } from '../repositories/projects.repository.js';
import {
  createProjectTask,
  deleteProjectTask,
  reorderProjectTasks,
  updateProjectTask,
} from '../services/tasks-service.js';
import {
  createProjectTaskGroup,
  deleteProjectTaskGroup,
  updateProjectTaskGroup,
} from '../services/tasks-groups-service.js';

export function registerTaskWrites(app: FastifyInstance): void {
  registerCreate(app);
  registerReorder(app);
  registerGroups(app);
  registerUpdateDelete(app);
}

function registerCreate(app: FastifyInstance): void {
  app.post<{ Params: { projectId: string }; Body: CreateTaskInput }>(
    '/',
    async (request, reply) => {
      const user = requireAuth(request, reply);
      if (!user) return;
      const project = await findProjectById(request.params.projectId);
      if (!project) return reply.code(404).send({ error: 'Not found' });
      if (!(await canEditTasks(user, project.id))) {
        return reply.code(403).send({ error: 'Forbidden' });
      }
      if (!request.body?.title) {
        return reply.code(400).send({ error: 'title required' });
      }
      try {
        const task = await createProjectTask(
          project.id,
          project.repoPath,
          request.body,
        );
        return reply.code(201).send(task);
      } catch (err) {
        return reply.code(400).send({ error: String(err) });
      }
    },
  );
}

function registerReorder(app: FastifyInstance): void {
  app.put<{ Params: { projectId: string }; Body: ReorderTasksInput }>(
    '/reorder',
    async (request, reply) => {
      const user = requireAuth(request, reply);
      if (!user) return;
      const project = await findProjectById(request.params.projectId);
      if (!project) return reply.code(404).send({ error: 'Not found' });
      if (!(await canEditTasks(user, project.id))) {
        return reply.code(403).send({ error: 'Forbidden' });
      }
      const columns = normalizeColumns(request.body?.columns);
      if (!columns) {
        return reply.code(400).send({ error: 'columns required' });
      }
      try {
        const items = await reorderProjectTasks(
          project.id,
          project.repoPath,
          { columns },
        );
        return { items };
      } catch (err) {
        return reply.code(400).send({ error: String(err) });
      }
    },
  );
}

function registerGroups(app: FastifyInstance): void {
  registerGroupCreate(app);
  registerGroupUpdate(app);
  registerGroupDelete(app);
}

function registerGroupCreate(app: FastifyInstance): void {
  app.post<{
    Params: { projectId: string };
    Body: { title: string; parentGroupId?: string | null };
  }>('/groups', async (request, reply) => {
    const user = requireAuth(request, reply);
    if (!user) return;
    const project = await findProjectById(request.params.projectId);
    if (!project) return reply.code(404).send({ error: 'Not found' });
    if (!(await canEditTasks(user, project.id))) {
      return reply.code(403).send({ error: 'Forbidden' });
    }
    try {
      const group = await createProjectTaskGroup(project.id, project.repoPath, {
        title: request.body?.title ?? '',
        parentGroupId:
          request.body?.parentGroupId !== undefined
            ? request.body.parentGroupId
            : null,
      });
      return reply.code(201).send(group);
    } catch (err) {
      return reply.code(400).send({ error: String(err) });
    }
  });
}

function registerGroupUpdate(app: FastifyInstance): void {
  app.patch<{
    Params: { projectId: string; groupId: string };
    Body: { title?: string; parentGroupId?: string | null };
  }>('/groups/:groupId', async (request, reply) => {
    const user = requireAuth(request, reply);
    if (!user) return;
    const project = await findProjectById(request.params.projectId);
    if (!project) return reply.code(404).send({ error: 'Not found' });
    if (!(await canEditTasks(user, project.id))) {
      return reply.code(403).send({ error: 'Forbidden' });
    }
    try {
      return await updateProjectTaskGroup(
        project.id,
        project.repoPath,
        request.params.groupId,
        {
          title: request.body?.title,
          parentGroupId: request.body?.parentGroupId,
        },
      );
    } catch (err) {
      return reply.code(400).send({ error: String(err) });
    }
  });
}

function registerGroupDelete(app: FastifyInstance): void {
  app.delete<{
    Params: { projectId: string; groupId: string };
  }>('/groups/:groupId', async (request, reply) => {
    const user = requireAuth(request, reply);
    if (!user) return;
    const project = await findProjectById(request.params.projectId);
    if (!project) return reply.code(404).send({ error: 'Not found' });
    if (!(await canEditTasks(user, project.id))) {
      return reply.code(403).send({ error: 'Forbidden' });
    }
    try {
      const ok = await deleteProjectTaskGroup(
        project.id,
        project.repoPath,
        request.params.groupId,
      );
      if (!ok) return reply.code(404).send({ error: 'Group not found' });
      return { ok: true };
    } catch (err) {
      return reply.code(400).send({ error: String(err) });
    }
  });
}

function normalizeColumns(
  raw: ReorderTasksInput['columns'] | undefined,
): Record<TaskStatus, string[]> | null {
  if (!raw || typeof raw !== 'object') return null;
  const columns = {} as Record<TaskStatus, string[]>;
  for (const status of TASK_STATUSES) {
    const ids = raw[status];
    if (!Array.isArray(ids) || ids.some((id) => typeof id !== 'string')) {
      return null;
    }
    columns[status] = ids;
  }
  return columns;
}

function registerUpdateDelete(app: FastifyInstance): void {
  app.patch<{
    Params: { projectId: string; taskId: string };
    Body: UpdateTaskInput;
  }>('/:taskId', async (request, reply) => {
    const user = requireAuth(request, reply);
    if (!user) return;
    const project = await findProjectById(request.params.projectId);
    if (!project) return reply.code(404).send({ error: 'Not found' });
    if (!(await canEditTasks(user, project.id))) {
      return reply.code(403).send({ error: 'Forbidden' });
    }
    try {
      const task = await updateProjectTask(
        project.id,
        project.repoPath,
        request.params.taskId,
        request.body ?? {},
      );
      if (!task) return reply.code(404).send({ error: 'Task not found' });
      return task;
    } catch (err) {
      return reply.code(400).send({ error: String(err) });
    }
  });

  app.delete<{ Params: { projectId: string; taskId: string } }>(
    '/:taskId',
    async (request, reply) => {
      const user = requireAuth(request, reply);
      if (!user) return;
      const project = await findProjectById(request.params.projectId);
      if (!project) return reply.code(404).send({ error: 'Not found' });
      if (!(await canDeleteTask(user, project.id))) {
        return reply.code(403).send({ error: 'Forbidden' });
      }
      const ok = await deleteProjectTask(
        project.id,
        project.repoPath,
        request.params.taskId,
      );
      if (!ok) return reply.code(404).send({ error: 'Task not found' });
      return { ok: true };
    },
  );
}
