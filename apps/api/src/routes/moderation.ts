import { FastifyPluginAsync } from 'fastify';
import { prisma } from '@dbu/database';
import { notifyPublished, notifyRejected, notifyRevision } from '../notify.js';

type Decision = 'publish' | 'reject' | 'revise';

const DECISIONS: Decision[] = ['publish', 'reject', 'revise'];

function errorShape(code: string, message: string) {
  return { error: { code, message, requestId: 'n/a' } };
}

function cleanNote(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const note = value.trim();
  return note.length > 0 ? note.slice(0, 500) : null;
}

async function nextConfessionNumber(): Promise<number> {
  const latest = await prisma.confession.aggregate({
    where: { confessionNumber: { not: null } },
    _max: { confessionNumber: true },
  });
  return (latest._max.confessionNumber ?? 0) + 1;
}

export const moderationRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('onRequest', async (req, reply) => {
    await req.jwtVerify().catch(() => void reply.status(401).send({ error: { code: 'unauthorized', message: 'Sign in required', requestId: 'n/a' } }));
  });

  app.get('/queue', async () => {
    return prisma.confession.findMany({
      where: { status: { in: ['pending', 'under_review', 'revision_requested'] } },
      orderBy: { createdAt: 'asc' },
      include: { category: true },
    });
  });

  app.post('/:id/decision', async (req, reply) => {
    const { id } = req.params as { id: string };
    const body = (req.body ?? {}) as { action?: unknown; reason?: unknown; note?: unknown };
    const action = body.action as Decision;
    if (!DECISIONS.includes(action)) {
      return reply.status(400).send(errorShape('validation_error', 'Choose publish, reject or revise.'));
    }

    const confession = await prisma.confession.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        confessionNumber: true,
        author: { select: { telegramId: true, language: true } },
      },
    });
    if (!confession) return reply.status(404).send(errorShape('not_found', 'That confession no longer exists.'));
    if (confession.status === 'published' || confession.status === 'removed') {
      return reply.status(409).send(errorShape('already_handled', 'That confession was already handled.'));
    }

    const reason = cleanNote(body.reason);
    const note = cleanNote(body.note) ?? reason;

    let number = confession.confessionNumber;
    if (action === 'publish') {
      number = number ?? (await nextConfessionNumber());
      await prisma.confession.update({
        where: { id },
        data: { status: 'published', confessionNumber: number, moderatorNote: note, rejectionReason: null },
      });
      if (confession.author) {
        void notifyPublished({
          telegramId: confession.author.telegramId,
          language: confession.author.language,
          number,
        });
      }
    } else if (action === 'reject') {
      await prisma.confession.update({
        where: { id },
        data: { status: 'rejected', rejectionReason: reason, moderatorNote: note },
      });
      if (confession.author) {
        void notifyRejected({
          telegramId: confession.author.telegramId,
          language: confession.author.language,
          number,
          reason,
        });
      }
    } else {
      await prisma.confession.update({
        where: { id },
        data: { status: 'revision_requested', moderatorNote: note },
      });
      if (confession.author) {
        void notifyRevision({
          telegramId: confession.author.telegramId,
          language: confession.author.language,
          number,
          note,
        });
      }
    }

    return { ok: true, id, action, status: action === 'publish' ? 'published' : action === 'reject' ? 'rejected' : 'revision_requested', number };
  });
};
