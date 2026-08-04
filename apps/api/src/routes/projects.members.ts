import type { FastifyInstance } from 'fastify';
import type {
  AddProjectMemberInput,
  UpdateProjectMemberInput,
} from '@mp/shared';
import { requireAuth } from '../auth/guards.js';
import { canManageProject, canViewProject } from '../auth/project-access.js';
import {
  addMember,
  listMembers,
  removeMember,
  updateMemberRole,
} from '../repositories/members.repository.js';
import { findUserById } from '../repositories/users.repository.js';

export function registerProjectMembers(app: FastifyInstance): void {
  registerMemberRead(app);
  registerMemberAdd(app);
  registerMemberUpdateDelete(app);
}

function registerMemberRead(app: FastifyInstance): void {
  app.get<{ Params: { projectId: string } }>(
    '/:projectId/members',
    async (request, reply) => {
      const user = requireAuth(request, reply);
      if (!user) return;
      if (!(await canViewProject(user, request.params.projectId))) {
        return reply.code(403).send({ error: 'Forbidden' });
      }
      return { items: await listMembers(request.params.projectId) };
    },
  );
}

function registerMemberAdd(app: FastifyInstance): void {
  app.post<{ Params: { projectId: string }; Body: AddProjectMemberInput }>(
    '/:projectId/members',
    async (request, reply) => {
      const user = requireAuth(request, reply);
      if (!user) return;
      if (!(await canManageProject(user, request.params.projectId))) {
        return reply.code(403).send({ error: 'Forbidden' });
      }
      const { userId, role } = request.body ?? {};
      if (!userId || !role) {
        return reply.code(400).send({ error: 'userId and role required' });
      }
      if (!(await findUserById(userId))) {
        return reply.code(404).send({ error: 'User not found' });
      }
      await addMember(request.params.projectId, userId, role);
      return reply.code(201).send({ ok: true });
    },
  );
}

function registerMemberUpdateDelete(app: FastifyInstance): void {
  app.patch<{
    Params: { projectId: string; userId: string };
    Body: UpdateProjectMemberInput;
  }>('/:projectId/members/:userId', async (request, reply) => {
    const user = requireAuth(request, reply);
    if (!user) return;
    if (!(await canManageProject(user, request.params.projectId))) {
      return reply.code(403).send({ error: 'Forbidden' });
    }
    if (!request.body?.role) {
      return reply.code(400).send({ error: 'role required' });
    }
    await updateMemberRole(
      request.params.projectId,
      request.params.userId,
      request.body.role,
    );
    return { ok: true };
  });

  app.delete<{ Params: { projectId: string; userId: string } }>(
    '/:projectId/members/:userId',
    async (request, reply) => {
      const user = requireAuth(request, reply);
      if (!user) return;
      if (!(await canManageProject(user, request.params.projectId))) {
        return reply.code(403).send({ error: 'Forbidden' });
      }
      await removeMember(request.params.projectId, request.params.userId);
      return { ok: true };
    },
  );
}
