import { FastifyPluginAsync } from 'fastify';
import { env } from '../env.js';

export const telegramRoutes: FastifyPluginAsync = async (app) => {
  app.post('/webhook', async (req, reply) => {
    const secret = req.headers['x-telegram-bot-api-secret-token'];
    if (env.TELEGRAM_WEBHOOK_SECRET && secret !== env.TELEGRAM_WEBHOOK_SECRET) {
      return void reply.status(401).send({ error: { code: 'unauthorized', message: 'Bad secret', requestId: 'n/a' } });
    }
    // Bot updates are handled by the bot worker; webhook endpoint reserved for production mode.
    return { ok: true };
  });
};
