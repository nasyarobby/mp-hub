import type { FastifyPluginAsync } from 'fastify';
import fp from 'fastify-plugin';
import fastifyCookie from '@fastify/cookie';
import fastifySecureSession from '@fastify/secure-session';
import type { SessionUser } from '@mp/shared';
import { env } from '../config/env.js';

declare module '@fastify/secure-session' {
  interface SessionData {
    user: SessionUser;
  }
}

const sessionPlugin: FastifyPluginAsync = async (app) => {
  await app.register(fastifyCookie);
  await app.register(fastifySecureSession, {
    key: Buffer.from(env.sessionSecret.padEnd(32, '0').slice(0, 32)),
    cookie: {
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      secure: env.nodeEnv === 'production',
    },
  });
};

export default fp(sessionPlugin);
