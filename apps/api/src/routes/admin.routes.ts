import type { FastifyPluginAsync } from 'fastify';
import type { CreateUserInput, UpdateUserInput } from '@mp/shared';
import { requireGlobalRole } from '../auth/guards.js';
import {
  createUser,
  listUsers,
  updateUser,
} from '../repositories/users.repository.js';
import { getDb } from '../db/connection.js';

export const adminRoutes: FastifyPluginAsync = async (app) => {
  app.get('/users', async (request, reply) => {
    if (!requireGlobalRole(request, reply, 'admin')) return;
    const items = await listUsers();
    return { items };
  });

  app.post<{ Body: CreateUserInput }>('/users', async (request, reply) => {
    if (!requireGlobalRole(request, reply, 'admin')) return;
    const body = request.body;
    if (!body?.username || !body?.email || !body?.password) {
      return reply.code(400).send({ error: 'username, email, password required' });
    }
    try {
      const user = await createUser(body);
      return reply.code(201).send(user);
    } catch (err) {
      return reply.code(409).send({ error: 'User already exists', details: String(err) });
    }
  });

  app.patch<{ Params: { id: string }; Body: UpdateUserInput }>(
    '/users/:id',
    async (request, reply) => {
      if (!requireGlobalRole(request, reply, 'admin')) return;
      const user = await updateUser(request.params.id, request.body ?? {});
      if (!user) return reply.code(404).send({ error: 'User not found' });
      return user;
    },
  );

  app.get('/settings', async (request, reply) => {
    if (!requireGlobalRole(request, reply, 'admin')) return;
    const rows = await getDb()('app_settings').select('*');
    const settings: Record<string, string> = {};
    for (const row of rows) settings[row.key] = row.value;
    return { settings };
  });

  app.put<{ Body: { settings: Record<string, string> } }>(
    '/settings',
    async (request, reply) => {
      if (!requireGlobalRole(request, reply, 'admin')) return;
      const settings = request.body?.settings ?? {};
      for (const [key, value] of Object.entries(settings)) {
        await getDb()('app_settings')
          .insert({ key, value })
          .onConflict('key')
          .merge({ value });
      }
      return { ok: true };
    },
  );
};
