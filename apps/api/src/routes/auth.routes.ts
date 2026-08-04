import type { FastifyPluginAsync } from 'fastify';
import type { LoginInput } from '@mp/shared';
import {
  findUserByUsernameOrEmail,
  verifyPassword,
} from '../repositories/users.repository.js';
import { requireAuth, toSessionUser } from '../auth/guards.js';

export const authRoutes: FastifyPluginAsync = async (app) => {
  app.post<{ Body: LoginInput }>('/login', async (request, reply) => {
    const { usernameOrEmail, password } = request.body ?? {};
    if (!usernameOrEmail || !password) {
      return reply.code(400).send({ error: 'usernameOrEmail and password required' });
    }
    const found = await findUserByUsernameOrEmail(usernameOrEmail);
    if (!found || !(await verifyPassword(found.passwordHash, password))) {
      return reply.code(401).send({ error: 'Invalid credentials' });
    }
    const sessionUser = toSessionUser(found);
    request.session.set('user', sessionUser);
    return { user: sessionUser };
  });

  app.post('/logout', async (request) => {
    request.session.delete();
    return { ok: true };
  });

  app.get('/me', async (request, reply) => {
    const user = requireAuth(request, reply);
    if (!user) return;
    return { user };
  });
};
