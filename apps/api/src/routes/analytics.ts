import { FastifyPluginAsync } from 'fastify';
import { prisma } from '@dbu/database';

export const analyticsRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('onRequest', async (req, reply) => {
    await req.jwtVerify().catch(() => void reply.status(401).send({ error: { code: 'unauthorized', message: 'Sign in required', requestId: 'n/a' } }));
  });

  app.get('/summary', async () => {
    const [users, confessions, published, pending, reports] = await Promise.all([
      prisma.user.count(),
      prisma.confession.count(),
      prisma.confession.count({ where: { status: 'published' } }),
      prisma.confession.count({ where: { status: 'pending' } }),
      prisma.report.count({ where: { status: 'open' } }),
    ]);
    return { users, confessions, published, pending, openReports: reports };
  });
};
