import type { FastifyInstance } from 'fastify';
import type { PublishProjectInput } from '@mp/shared';
import { PROJECT_MD_FILENAME, TASKS_MD_FILENAME } from '@mp/shared';
import { requireAuth } from '../auth/guards.js';
import {
  canEditTasks,
  canManageProject,
  canViewProject,
} from '../auth/project-access.js';
import {
  findProjectById,
  updateProjectMeta,
} from '../repositories/projects.repository.js';
import {
  findVersion,
  insertVersion,
  listVersions,
} from '../repositories/versions.repository.js';
import {
  diffTags,
  hasUncommittedChanges,
  publishRepo,
  readWorkingFile,
  showFileAtTag,
  writeWorkingFile,
} from '../services/git-repo.js';
import { syncProjectMetaFromMarkdown } from '../services/project-meta-sync.js';
import { withProjectLock } from '../services/project-lock.js';

export function registerProjectDocuments(app: FastifyInstance): void {
  registerDocumentRoutes(app);
  registerVersionListPublish(app);
  registerVersionReadDiff(app);
}

function registerDocumentRoutes(app: FastifyInstance): void {
  registerProjectMdRoutes(app);
  registerTasksMdRoutes(app);
  registerWorkingTreeRoute(app);
}

function registerProjectMdRoutes(app: FastifyInstance): void {
  app.get<{ Params: { projectId: string } }>(
    '/:projectId/document',
    async (request, reply) => {
      const user = requireAuth(request, reply);
      if (!user) return;
      const project = await findProjectById(request.params.projectId);
      if (!project) return reply.code(404).send({ error: 'Not found' });
      if (!(await canViewProject(user, project.id))) {
        return reply.code(403).send({ error: 'Forbidden' });
      }
      const content = await readWorkingFile(project.repoPath, PROJECT_MD_FILENAME);
      return { content };
    },
  );

  app.put<{ Params: { projectId: string }; Body: { content: string } }>(
    '/:projectId/document',
    async (request, reply) => {
      const user = requireAuth(request, reply);
      if (!user) return;
      const project = await findProjectById(request.params.projectId);
      if (!project) return reply.code(404).send({ error: 'Not found' });
      if (!(await canManageProject(user, project.id))) {
        return reply.code(403).send({ error: 'Forbidden' });
      }
      if (typeof request.body?.content !== 'string') {
        return reply.code(400).send({ error: 'content required' });
      }
      await withProjectLock(project.id, async () => {
        await writeWorkingFile(
          project.repoPath,
          PROJECT_MD_FILENAME,
          request.body.content,
        );
        await syncProjectMetaFromMarkdown(project.id, request.body.content);
      });
      return { ok: true };
    },
  );
}

function registerTasksMdRoutes(app: FastifyInstance): void {
  app.get<{ Params: { projectId: string } }>(
    '/:projectId/tasks-document',
    async (request, reply) => {
      const user = requireAuth(request, reply);
      if (!user) return;
      const project = await findProjectById(request.params.projectId);
      if (!project) return reply.code(404).send({ error: 'Not found' });
      if (!(await canViewProject(user, project.id))) {
        return reply.code(403).send({ error: 'Forbidden' });
      }
      const content = await readWorkingFile(project.repoPath, TASKS_MD_FILENAME);
      return { content };
    },
  );

  app.put<{ Params: { projectId: string }; Body: { content: string } }>(
    '/:projectId/tasks-document',
    async (request, reply) => {
      const user = requireAuth(request, reply);
      if (!user) return;
      const project = await findProjectById(request.params.projectId);
      if (!project) return reply.code(404).send({ error: 'Not found' });
      if (!(await canEditTasks(user, project.id))) {
        return reply.code(403).send({ error: 'Forbidden' });
      }
      if (typeof request.body?.content !== 'string') {
        return reply.code(400).send({ error: 'content required' });
      }
      await withProjectLock(project.id, async () => {
        await writeWorkingFile(
          project.repoPath,
          TASKS_MD_FILENAME,
          request.body.content,
        );
      });
      return { ok: true };
    },
  );
}

function registerWorkingTreeRoute(app: FastifyInstance): void {
  app.get<{ Params: { projectId: string } }>(
    '/:projectId/working-tree',
    async (request, reply) => {
      const user = requireAuth(request, reply);
      if (!user) return;
      const project = await findProjectById(request.params.projectId);
      if (!project) return reply.code(404).send({ error: 'Not found' });
      if (!(await canViewProject(user, project.id))) {
        return reply.code(403).send({ error: 'Forbidden' });
      }
      return { dirty: await hasUncommittedChanges(project.repoPath) };
    },
  );
}

function registerVersionListPublish(app: FastifyInstance): void {
  app.get<{ Params: { projectId: string } }>(
    '/:projectId/versions',
    async (request, reply) => {
      const user = requireAuth(request, reply);
      if (!user) return;
      if (!(await canViewProject(user, request.params.projectId))) {
        return reply.code(403).send({ error: 'Forbidden' });
      }
      return { items: await listVersions(request.params.projectId) };
    },
  );

  app.post<{ Params: { projectId: string }; Body: PublishProjectInput }>(
    '/:projectId/publish',
    async (request, reply) => {
      const user = requireAuth(request, reply);
      if (!user) return;
      const project = await findProjectById(request.params.projectId);
      if (!project) return reply.code(404).send({ error: 'Not found' });
      if (!(await canManageProject(user, project.id))) {
        return reply.code(403).send({ error: 'Forbidden' });
      }
      const version = await withProjectLock(project.id, () =>
        publishProjectVersion(project, user.id, request.body?.message),
      );
      return reply.code(201).send(version);
    },
  );
}

function registerVersionReadDiff(app: FastifyInstance): void {
  app.get<{ Params: { projectId: string; version: string } }>(
    '/:projectId/versions/:version',
    async (request, reply) => {
      const user = requireAuth(request, reply);
      if (!user) return;
      const project = await findProjectById(request.params.projectId);
      if (!project) return reply.code(404).send({ error: 'Not found' });
      if (!(await canViewProject(user, project.id))) {
        return reply.code(403).send({ error: 'Forbidden' });
      }
      return loadVersionBundle(project, Number(request.params.version), reply);
    },
  );

  app.get<{
    Params: { projectId: string };
    Querystring: { from: string; to: string };
  }>('/:projectId/diff', async (request, reply) => {
    const user = requireAuth(request, reply);
    if (!user) return;
    const project = await findProjectById(request.params.projectId);
    if (!project) return reply.code(404).send({ error: 'Not found' });
    if (!(await canViewProject(user, project.id))) {
      return reply.code(403).send({ error: 'Forbidden' });
    }
    const fromMeta = await findVersion(project.id, Number(request.query.from));
    const toMeta = await findVersion(project.id, Number(request.query.to));
    if (!fromMeta || !toMeta) {
      return reply.code(404).send({ error: 'Version not found' });
    }
    const diff = await diffTags(project.repoPath, fromMeta.gitTag, toMeta.gitTag);
    return { diff };
  });
}

async function publishProjectVersion(
  project: { id: string; repoPath: string; latestVersion: number },
  userId: string,
  message?: string,
) {
  const projectMd = await readWorkingFile(project.repoPath, PROJECT_MD_FILENAME);
  await syncProjectMetaFromMarkdown(project.id, projectMd);
  const next = project.latestVersion + 1;
  const { tag, sha } = await publishRepo({
    repoPath: project.repoPath,
    version: next,
    message: message ?? `Publish v${next}`,
  });
  const row = await insertVersion({
    projectId: project.id,
    version: next,
    gitTag: tag,
    commitSha: sha,
    publishedBy: userId,
    message: message ?? null,
  });
  await updateProjectMeta(project.id, { latestVersion: next });
  return row;
}

async function loadVersionBundle(
  project: { id: string; repoPath: string },
  ver: number,
  reply: { code: (n: number) => { send: (b: unknown) => unknown } },
) {
  const meta = await findVersion(project.id, ver);
  if (!meta) return reply.code(404).send({ error: 'Version not found' });
  const projectMd = await showFileAtTag(
    project.repoPath,
    meta.gitTag,
    PROJECT_MD_FILENAME,
  );
  const tasksMd = await showFileAtTag(
    project.repoPath,
    meta.gitTag,
    TASKS_MD_FILENAME,
  );
  return { version: meta, projectMd, tasksMd };
}
