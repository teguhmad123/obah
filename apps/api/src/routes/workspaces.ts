import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { getUserId, ensureWorkspaceAccess } from '../lib/auth.js';
import { sendError } from '../lib/errors.js';
import { cacheGet, cacheSet, cacheDel, cacheKeys } from '../lib/cache.js';

const workspaceSchema = z.object({
  name: z.string().min(1),
});

export async function workspaceRoutes(app: FastifyInstance) {
  app.addHook('onRequest', app.authenticate);

  app.get('/workspaces', async (request, reply) => {
    const userId = getUserId(request);
    const cacheKey = cacheKeys.workspaces(userId);
    const cached = await cacheGet<unknown>(cacheKey);
    if (cached) return reply.send(cached);

    const workspaces = await prisma.workspace.findMany({
      where: { members: { some: { userId } } },
      include: {
        _count: { select: { projects: true, members: true } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    await cacheSet(cacheKey, { workspaces });
    return reply.send({ workspaces });
  });

  app.post('/workspaces', async (request, reply) => {
    const parsed = workspaceSchema.safeParse(request.body);
    if (!parsed.success) {
      return sendError(reply, 400, parsed.error.errors[0]?.message ?? 'Invalid input');
    }

    const userId = getUserId(request);
    const workspace = await prisma.workspace.create({
      data: {
        name: parsed.data.name,
        members: { create: { userId, role: 'OWNER' } },
      },
      include: { _count: { select: { projects: true, members: true } } },
    });

    await cacheDel(cacheKeys.workspaces(userId));
    return reply.status(201).send({ workspace });
  });

  app.get('/workspaces/:id', async (request, reply) => {
    const userId = getUserId(request);
    const { id } = request.params as { id: string };

    try {
      await ensureWorkspaceAccess(userId, id, prisma);
    } catch {
      return sendError(reply, 404, 'Workspace not found');
    }

    const workspace = await prisma.workspace.findUnique({
      where: { id },
      include: {
        projects: { orderBy: { updatedAt: 'desc' } },
        members: {
          include: { user: { select: { id: true, name: true, email: true } } },
        },
      },
    });

    return reply.send({ workspace });
  });

  app.patch('/workspaces/:id', async (request, reply) => {
    const parsed = workspaceSchema.safeParse(request.body);
    if (!parsed.success) {
      return sendError(reply, 400, parsed.error.errors[0]?.message ?? 'Invalid input');
    }

    const userId = getUserId(request);
    const { id } = request.params as { id: string };

    try {
      await ensureWorkspaceAccess(userId, id, prisma);
    } catch {
      return sendError(reply, 404, 'Workspace not found');
    }

    const workspace = await prisma.workspace.update({
      where: { id },
      data: { name: parsed.data.name },
    });

    await cacheDel(cacheKeys.workspaces(userId));
    return reply.send({ workspace });
  });

  app.delete('/workspaces/:id', async (request, reply) => {
    const userId = getUserId(request);
    const { id } = request.params as { id: string };

    const member = await prisma.workspaceMember.findUnique({
      where: { userId_workspaceId: { userId, workspaceId: id } },
    });
    if (!member || member.role !== 'OWNER') {
      return sendError(reply, 403, 'Only workspace owner can delete');
    }

    await prisma.workspace.delete({ where: { id } });
    await cacheDel(cacheKeys.workspaces(userId));
    return reply.status(204).send();
  });
}
