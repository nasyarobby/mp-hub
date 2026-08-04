import type { FastifyInstance } from 'fastify';
import type { CreateProjectInput, UpdateProjectInput } from '@mp/shared';
import { requireAuth, requireGlobalRole } from '../auth/guards.js';
import { canManageProject, canViewProject } from '../auth/project-access.js';
import {
  findProjectById,
  listProjects,
  listProjectsForUser,
  updateProjectMeta,
} from '../repositories/projects.repository.js';
import {
  createProjectWithRepo,
  ProjectSlugConflictError,
  ProjectSlugInvalidError,
} from '../services/project-create.js';
import { enrichProjectsWithTaskCounts } from '../services/project-task-counts.js';

export function registerProjectCrud(app: FastifyInstance): void {
  registerListAndCreate(app);
  registerGetAndPatch(app);
}

function registerListAndCreate(app: FastifyInstance): void {
  app.get('/', async (request, reply) => {
    const user = requireAuth(request, reply);
    if (!user) return;
    const projects =
      user.globalRole === 'admin' || user.globalRole === 'manager'
        ? await listProjects()
        : await listProjectsForUser(user.id);
    const items = await enrichProjectsWithTaskCounts(projects);
    return { items };
  });

  app.post<{ Body: CreateProjectInput }>('/', async (request, reply) => {
    const user = requireGlobalRole(request, reply, ['manager', 'admin']);
    if (!user) return;
    const body = request.body;
    if (!body?.title?.trim()) {
      return reply.code(400).send({ error: 'title required' });
    }
    try {
      const project = await createProjectWithRepo(
        { ...body, title: body.title.trim() },
        user.id,
      );
      return reply.code(201).send(project);
    } catch (err) {
      if (err instanceof ProjectSlugInvalidError) {
        return reply.code(400).send({ error: err.message });
      }
      if (err instanceof ProjectSlugConflictError) {
        return reply.code(409).send({ error: 'Slug already in use' });
      }
      return reply
        .code(409)
        .send({ error: 'Could not create project', details: String(err) });
    }
  });
}

function registerGetAndPatch(app: FastifyInstance): void {
  app.get<{ Params: { projectId: string } }>(
    '/:projectId',
    async (request, reply) => {
      const user = requireAuth(request, reply);
      if (!user) return;
      const project = await findProjectById(request.params.projectId);
      if (!project) return reply.code(404).send({ error: 'Not found' });
      if (!(await canViewProject(user, project.id))) {
        return reply.code(403).send({ error: 'Forbidden' });
      }
      return project;
    },
  );

  app.patch<{ Params: { projectId: string }; Body: UpdateProjectInput }>(
    '/:projectId',
    async (request, reply) => {
      const user = requireAuth(request, reply);
      if (!user) return;
      const project = await findProjectById(request.params.projectId);
      if (!project) return reply.code(404).send({ error: 'Not found' });
      if (!(await canManageProject(user, project.id))) {
        return reply.code(403).send({ error: 'Forbidden' });
      }
      return updateProjectMeta(project.id, request.body ?? {});
    },
  );
}
