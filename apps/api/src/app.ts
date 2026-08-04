import Fastify from 'fastify';
import cors from '@fastify/cors';
import fastifyStatic from '@fastify/static';
import { existsSync } from 'node:fs';
import { env } from './config/env.js';
import sessionPlugin from './plugins/session.js';
import { authRoutes } from './routes/auth.routes.js';
import { adminRoutes } from './routes/admin.routes.js';
import { projectRoutes } from './routes/projects.routes.js';
import { taskRoutes } from './routes/tasks.routes.js';

export async function buildApp() {
  const app = Fastify({ logger: true });

  await app.register(cors, {
    origin: true,
    credentials: true,
  });
  await app.register(sessionPlugin);

  await app.register(authRoutes, { prefix: '/api/auth' });
  await app.register(adminRoutes, { prefix: '/api/admin' });
  await app.register(projectRoutes, { prefix: '/api/projects' });
  await app.register(taskRoutes, { prefix: '/api/projects/:projectId/tasks' });

  app.get('/api/health', async () => ({ ok: true }));

  if (existsSync(env.webDistPath)) {
    await app.register(fastifyStatic, {
      root: env.webDistPath,
      prefix: '/',
    });
    app.setNotFoundHandler((request, reply) => {
      if (request.url.startsWith('/api')) {
        return reply.code(404).send({ error: 'Not found' });
      }
      return reply.sendFile('index.html');
    });
  }

  return app;
}

export async function startApp(): Promise<void> {
  const app = await buildApp();
  await app.listen({ host: env.host, port: env.port });
  app.log.info(`API listening on ${env.host}:${env.port}`);
  app.log.info(`Git repos root: ${env.gitReposRoot}`);
}
