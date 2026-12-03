import Fastify, { FastifyInstance } from 'fastify';
import jwt from '@fastify/jwt';
import cors from '@fastify/cors';
import { randomUUID } from 'node:crypto';
import { prisma } from '@dbu/database';
import { authRoutes } from './routes/auth.js';
import { confessionRoutes } from './routes/confessions.js';
import { moderationRoutes } from './routes/moderation.js';
import { reportRoutes } from './routes/reports.js';
import { analyticsRoutes } from './routes/analytics.js';
import { telegramRoutes } from './routes/telegram.js';
import { env } from './env.js';

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({ logger: true });

  await app.register(cors, { origin: env.ADMIN_ORIGIN });
  await app.register(jwt, { secret: env.JWT_SECRET });

  app.addHook('onRequest', (req, _reply, done) => {
    (req as any).requestId = randomUUID();
    done();
  });

  app.setErrorHandler((err, req, reply) => {
    req.log.error(err);
    const status = err.statusCode ?? 500;
    void reply.status(status).send({
      error: {
        code: status === 500 ? 'internal_error' : err.code ?? 'request_error',
        message: status === 500 ? 'Something went wrong.' : err.message,
        requestId: (req as any).requestId ?? 'n/a',
      },
    });
  });

  app.get('/health', async () => {
    await prisma.$queryRaw`SELECT 1`;
    return { ok: true };
  });

  await app.register(authRoutes, { prefix: '/api/v1/auth' });
  await app.register(confessionRoutes, { prefix: '/api/v1/confessions' });
  await app.register(moderationRoutes, { prefix: '/api/v1/moderation' });
  await app.register(reportRoutes, { prefix: '/api/v1/reports' });
  await app.register(analyticsRoutes, { prefix: '/api/v1/analytics' });
  await app.register(telegramRoutes, { prefix: '/api/v1/telegram' });

  return app;
}

if (process.env.NODE_ENV !== 'test') {
  buildApp()
    .then((app) => app.listen({ port: env.PORT, host: '0.0.0.0' }))
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
