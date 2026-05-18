import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { getUserId, ensureWorkspaceAccess } from '../lib/auth.js';
import { sendError } from '../lib/errors.js';

const projectSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
});

export async function projectRoutes(app: FastifyInstance) {
  app.addHook('onRequest', app.authenticate);

  app.get('/workspaces/:workspaceId/projects', async (request, reply) => {
    const userId = getUserId(request);
    const { workspaceId } = request.params as { workspaceId: string };

    try {
      await ensureWorkspaceAccess(userId, workspaceId, prisma);
    } catch {
      return sendError(reply, 404, 'Workspace not found');
    }

    const projects = await prisma.project.findMany({
      where: { workspaceId },
      include: { _count: { select: { tasks: true } } },
      orderBy: { updatedAt: 'desc' },
    });

    return reply.send({ projects });
  });

  app.post('/workspaces/:workspaceId/projects', async (request, reply) => {
    const parsed = projectSchema.safeParse(request.body);
    if (!parsed.success) {
      return sendError(reply, 400, parsed.error.errors[0]?.message ?? 'Invalid input');
    }

    const userId = getUserId(request);
    const { workspaceId } = request.params as { workspaceId: string };

    try {
      await ensureWorkspaceAccess(userId, workspaceId, prisma);
    } catch {
      return sendError(reply, 404, 'Workspace not found');
    }

    const project = await prisma.project.create({
      data: {
        name: parsed.data.name,
        description: parsed.data.description,
        workspaceId,
      },
    });

    return reply.status(201).send({ project });
  });

  app.get('/projects/:id', async (request, reply) => {
    const userId = getUserId(request);
    const { id } = request.params as { id: string };

    const project = await prisma.project.findUnique({
      where: { id },
      include: { workspace: true },
    });

    if (!project) {
      return sendError(reply, 404, 'Project not found');
    }

    try {
      await ensureWorkspaceAccess(userId, project.workspaceId, prisma);
    } catch {
      return sendError(reply, 404, 'Project not found');
    }

    return reply.send({ project });
  });

  app.patch('/projects/:id', async (request, reply) => {
    const parsed = projectSchema.partial().safeParse(request.body);
    if (!parsed.success) {
      return sendError(reply, 400, parsed.error.errors[0]?.message ?? 'Invalid input');
    }

    const userId = getUserId(request);
    const { id } = request.params as { id: string };

    const existing = await prisma.project.findUnique({ where: { id } });
    if (!existing) {
      return sendError(reply, 404, 'Project not found');
    }

    try {
      await ensureWorkspaceAccess(userId, existing.workspaceId, prisma);
    } catch {
      return sendError(reply, 404, 'Project not found');
    }

    const project = await prisma.project.update({
      where: { id },
      data: parsed.data,
    });

    return reply.send({ project });
  });

  app.delete('/projects/:id', async (request, reply) => {
    const userId = getUserId(request);
    const { id } = request.params as { id: string };

    const existing = await prisma.project.findUnique({ where: { id } });
    if (!existing) {
      return sendError(reply, 404, 'Project not found');
    }

    try {
      await ensureWorkspaceAccess(userId, existing.workspaceId, prisma);
    } catch {
      return sendError(reply, 404, 'Project not found');
    }

    await prisma.project.delete({ where: { id } });
    return reply.status(204).send();
  });
}
