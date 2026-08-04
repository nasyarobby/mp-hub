import type { FastifyInstance } from 'fastify';
import type { RestoreProjectInput } from '@mp/shared';
import { requireAuth } from '../auth/guards.js';
import { canManageProject } from '../auth/project-access.js';
import { findProjectById } from '../repositories/projects.repository.js';
import { restoreProjectVersion } from '../services/project-restore.js';

export function registerProjectRestore(app: FastifyInstance): void {
  app.post<{ Params: { projectId: string }; Body: RestoreProjectInput }>(
    '/:projectId/restore',
    async (request, reply) => {
      const user = requireAuth(request, reply);
      if (!user) return;
      const project = await findProjectById(request.params.projectId);
      if (!project) return reply.code(404).send({ error: 'Not found' });
      if (!(await canManageProject(user, project.id))) {
        return reply.code(403).send({ error: 'Forbidden' });
      }
      const version = Number(request.body?.version);
      if (!Number.isFinite(version) || version < 1) {
        return reply.code(400).send({ error: 'version required' });
      }
      try {
        const result = await restoreProjectVersion({
          project,
          version,
          userId: user.id,
          publish: Boolean(request.body?.publish),
          message: request.body?.message,
        });
        return result;
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        const code = msg === 'Version not found' ? 404 : 400;
        return reply.code(code).send({ error: msg });
      }
    },
  );
}
