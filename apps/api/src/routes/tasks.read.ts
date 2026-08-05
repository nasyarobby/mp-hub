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
  getProjectTaskPlan,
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
  registerTaskList(app);
  registerTaskPlan(app);
  registerTaskGet(app);
}

function registerTaskList(app: FastifyInstance): void {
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
}

function registerTaskPlan(app: FastifyInstance): void {
  app.get<{ Params: { projectId: string } }>(
    '/plan',
    async (request, reply) => {
      const user = requireAuth(request, reply);
      if (!user) return;
      const project = await findProjectById(request.params.projectId);
      if (!project) return reply.code(404).send({ error: 'Not found' });
      if (!(await canViewProject(user, project.id))) {
        return reply.code(403).send({ error: 'Forbidden' });
      }
      const plan = await getProjectTaskPlan(project.id, project.repoPath);
      return { root: buildTaskPlanTree(project.title, plan) };
    },
  );
}

function registerTaskGet(app: FastifyInstance): void {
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
      const task = await getProjectTask(
        project.id,
        project.repoPath,
        request.params.taskId,
      );
      if (!task) return reply.code(404).send({ error: 'Task not found' });
      return task;
    },
  );
}

type TaskPlanTreeGroupNode = {
  kind: 'group';
  id: string;
  title: string;
  children: TaskPlanTreeNode[];
};

type TaskPlanTreeTaskNode = {
  kind: 'task';
  id: string;
  title: string;
  status: TaskStatus;
  startDate: string | null;
  endDate: string | null;
  groupId: string | null;
};

type TaskPlanTreeNode = TaskPlanTreeGroupNode | TaskPlanTreeTaskNode;

function buildTaskPlanTree(
  rootTitle: string,
  plan: { groups: { id: string; title: string; parentGroupId: string | null }[]; tasks: { id: string; title: string; status: TaskStatus; startDate: string | null; endDate: string | null; groupId: string | null }[] },
): TaskPlanTreeGroupNode {
  const groupsById = new Map<string, TaskPlanTreeGroupNode>();
  for (const g of plan.groups) {
    groupsById.set(g.id, {
      kind: 'group',
      id: g.id,
      title: g.title,
      children: [],
    });
  }

  const rootChildren: TaskPlanTreeNode[] = [];

  // Nest group nodes first, preserving `groups` appearance order.
  for (const g of plan.groups) {
    const node = groupsById.get(g.id);
    if (!node) continue;
    const parentId = g.parentGroupId;
    if (parentId && groupsById.has(parentId)) {
      groupsById.get(parentId)!.children.push(node);
    } else {
      rootChildren.push(node);
    }
  }

  // Then insert tasks under their assigned group (or root).
  for (const t of plan.tasks) {
    const taskNode: TaskPlanTreeTaskNode = {
      kind: 'task',
      id: t.id,
      title: t.title,
      status: t.status,
      startDate: t.startDate,
      endDate: t.endDate,
      groupId: t.groupId,
    };
    if (t.groupId && groupsById.has(t.groupId)) {
      groupsById.get(t.groupId)!.children.push(taskNode);
    } else {
      rootChildren.push(taskNode);
    }
  }

  return {
    kind: 'group',
    id: 'root',
    title: rootTitle,
    children: rootChildren,
  };
}

function parseStatusQuery(value?: string): TaskStatus | undefined {
  if (!value) return undefined;
  if ((TASK_STATUSES as string[]).includes(value)) return value as TaskStatus;
  return undefined;
}
