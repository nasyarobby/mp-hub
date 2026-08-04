import type { FastifyReply, FastifyRequest } from 'fastify';
import type { GlobalRole, SessionUser } from '@mp/shared';

export function getSessionUser(request: FastifyRequest): SessionUser | null {
  return request.session.get('user') ?? null;
}

export function requireAuth(
  request: FastifyRequest,
  reply: FastifyReply,
): SessionUser | null {
  const user = getSessionUser(request);
  if (!user) {
    void reply.code(401).send({ error: 'Unauthorized' });
    return null;
  }
  return user;
}

export function requireGlobalRole(
  request: FastifyRequest,
  reply: FastifyReply,
  roles: GlobalRole | GlobalRole[],
): SessionUser | null {
  const user = requireAuth(request, reply);
  if (!user) return null;
  const allowed = Array.isArray(roles) ? roles : [roles];
  if (user.globalRole === 'admin' || allowed.includes(user.globalRole)) {
    return user;
  }
  void reply.code(403).send({ error: 'Forbidden' });
  return null;
}

export function toSessionUser(user: {
  id: string;
  username: string;
  email: string;
  globalRole: GlobalRole;
}): SessionUser {
  return {
    id: user.id,
    username: user.username,
    email: user.email,
    globalRole: user.globalRole,
  };
}
