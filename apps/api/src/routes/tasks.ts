import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { TaskPriority, TaskStatus } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { getUserId, ensureWorkspaceAccess } from '../lib/auth.js';
import { sendError } from '../lib/errors.js';
import { cacheGet, cacheSet, cacheDelPattern, cacheKeys } from '../lib/cache.js';

const taskCreateSchema = z.object({
  title: z.string().min(1),
  description: z.string().optional(),
  status: z.nativeEnum(TaskStatus).optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  dueDate: z.string().datetime().optional().nullable(),
  assigneeId: z.string().optional().nullable(),
});

const taskUpdateSchema = taskCreateSchema.partial();

export async function taskRoutes(app: FastifyInstance) {
  app.addHook('onRequest', app.authenticate);

  async function getProjectWithAccess(userId: string, projectId: string) {
    const project = await prisma.project.findUnique({ where: { id: projectId } });
    if (!project) return null;
    try {
      await ensureWorkspaceAccess(userId, project.workspaceId, prisma);
    } catch {
      return null;
    }
    return project;
  }

  app.get('/projects/:projectId/tasks', async (request, reply) => {
    const userId = getUserId(request);
    const { projectId } = request.params as { projectId: string };
    const { status, priority } = request.query as { status?: TaskStatus; priority?: TaskPriority };

    const project = await getProjectWithAccess(userId, projectId);
    if (!project) {
      return sendError(reply, 404, 'Project not found');
    }

    const filterKey = `${status ?? ''}:${priority ?? ''}`;
    const cacheKey = `${cacheKeys.tasks(projectId)}:${filterKey}`;
    const cached = await cacheGet<unknown>(cacheKey);
    if (cached) return reply.send(cached);

    const tasks = await prisma.task.findMany({
      where: {
        projectId,
        ...(status ? { status } : {}),
        ...(priority ? { priority } : {}),
      },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
      },
      orderBy: [{ dueDate: 'asc' }, { updatedAt: 'desc' }],
    });

    const payload = { tasks };
    await cacheSet(cacheKey, payload);
    return reply.send(payload);
  });

  app.post('/projects/:projectId/tasks', async (request, reply) => {
    const parsed = taskCreateSchema.safeParse(request.body);
    if (!parsed.success) {
      return sendError(reply, 400, parsed.error.errors[0]?.message ?? 'Invalid input');
    }

    const userId = getUserId(request);
    const { projectId } = request.params as { projectId: string };

    const project = await getProjectWithAccess(userId, projectId);
    if (!project) {
      return sendError(reply, 404, 'Project not found');
    }

    const task = await prisma.task.create({
      data: {
        title: parsed.data.title,
        description: parsed.data.description,
        status: parsed.data.status,
        priority: parsed.data.priority,
        dueDate: parsed.data.dueDate ? new Date(parsed.data.dueDate) : null,
        assigneeId: parsed.data.assigneeId ?? null,
        projectId,
      },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
      },
    });

    await cacheDelPattern(`${cacheKeys.tasks(projectId)}*`);
    return reply.status(201).send({ task });
  });

  app.get('/tasks/:id', async (request, reply) => {
    const userId = getUserId(request);
    const { id } = request.params as { id: string };

    const task = await prisma.task.findUnique({
      where: { id },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
        project: true,
      },
    });

    if (!task) {
      return sendError(reply, 404, 'Task not found');
    }

    const project = await getProjectWithAccess(userId, task.projectId);
    if (!project) {
      return sendError(reply, 404, 'Task not found');
    }

    return reply.send({ task });
  });

  app.patch('/tasks/:id', async (request, reply) => {
    const parsed = taskUpdateSchema.safeParse(request.body);
    if (!parsed.success) {
      return sendError(reply, 400, parsed.error.errors[0]?.message ?? 'Invalid input');
    }

    const userId = getUserId(request);
    const { id } = request.params as { id: string };

    const existing = await prisma.task.findUnique({ where: { id } });
    if (!existing) {
      return sendError(reply, 404, 'Task not found');
    }

    const project = await getProjectWithAccess(userId, existing.projectId);
    if (!project) {
      return sendError(reply, 404, 'Task not found');
    }

    const { dueDate, ...rest } = parsed.data;
    const task = await prisma.task.update({
      where: { id },
      data: {
        ...rest,
        ...(dueDate !== undefined
          ? { dueDate: dueDate ? new Date(dueDate) : null }
          : {}),
      },
      include: {
        assignee: { select: { id: true, name: true, email: true } },
      },
    });

    await cacheDelPattern(`${cacheKeys.tasks(existing.projectId)}*`);
    return reply.send({ task });
  });

  app.delete('/tasks/:id', async (request, reply) => {
    const userId = getUserId(request);
    const { id } = request.params as { id: string };

    const existing = await prisma.task.findUnique({ where: { id } });
    if (!existing) {
      return sendError(reply, 404, 'Task not found');
    }

    const project = await getProjectWithAccess(userId, existing.projectId);
    if (!project) {
      return sendError(reply, 404, 'Task not found');
    }

    await prisma.task.delete({ where: { id } });
    await cacheDelPattern(`${cacheKeys.tasks(existing.projectId)}*`);
    return reply.status(204).send();
  });
}
