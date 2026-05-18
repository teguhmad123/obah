import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const password = await bcrypt.hash('password123', 10);

  const user = await prisma.user.upsert({
    where: { email: 'demo@obah.app' },
    update: {},
    create: {
      email: 'demo@obah.app',
      password,
      name: 'Demo User',
    },
  });

  const workspace = await prisma.workspace.upsert({
    where: { id: 'seed-workspace' },
    update: {},
    create: {
      id: 'seed-workspace',
      name: 'Demo Workspace',
      members: {
        create: { userId: user.id, role: 'OWNER' },
      },
    },
  });

  const project = await prisma.project.upsert({
    where: { id: 'seed-project' },
    update: {},
    create: {
      id: 'seed-project',
      name: 'Sprint Alpha',
      description: 'First demo project',
      workspaceId: workspace.id,
    },
  });

  await prisma.task.deleteMany({ where: { projectId: project.id } });

  await prisma.task.createMany({
    data: [
      {
        title: 'Set up workspace',
        status: 'DONE',
        priority: 'HIGH',
        projectId: project.id,
        assigneeId: user.id,
        dueDate: new Date(),
      },
      {
        title: 'Review task board',
        status: 'IN_PROGRESS',
        priority: 'MEDIUM',
        projectId: project.id,
        assigneeId: user.id,
        dueDate: new Date(Date.now() + 86400000 * 2),
      },
      {
        title: 'Plan next sprint',
        status: 'TODO',
        priority: 'LOW',
        projectId: project.id,
        dueDate: new Date(Date.now() + 86400000 * 7),
      },
    ],
  });

  console.log('Seed complete: demo@obah.app / password123');
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
