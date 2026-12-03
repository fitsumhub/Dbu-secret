import { FastifyPluginAsync } from 'fastify';
import { prisma } from '@dbu/database';

export const reportRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('onRequest', async (req, reply) => {
    await req.jwtVerify().catch(() => void reply.status(401).send({ error: { code: 'unauthorized', message: 'Sign in required', requestId: 'n/a' } }));
  });

  app.get('/', async () => prisma.report.findMany({ where: { status: 'open' }, orderBy: { createdAt: 'desc' } }));
};
