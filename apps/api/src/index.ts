import Fastify from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import rateLimit from '@fastify/rate-limit';
import { connectRedis } from './lib/redis.js';
import { prisma } from './lib/prisma.js';
import { authRoutes } from './routes/auth.js';
import { workspaceRoutes } from './routes/workspaces.js';
import { projectRoutes } from './routes/projects.js';
import { taskRoutes } from './routes/tasks.js';

const PORT = Number(process.env.PORT ?? 3001);
const CORS_ORIGIN = process.env.CORS_ORIGIN ?? 'http://localhost:5173';
const JWT_SECRET = process.env.JWT_SECRET ?? 'dev-secret-change-me';

const app = Fastify({ logger: true });

await app.register(cors, {
  origin: CORS_ORIGIN,
  credentials: true,
});

await app.register(rateLimit, {
  max: 100,
  timeWindow: '1 minute',
});

await app.register(jwt, {
  secret: JWT_SECRET,
});

app.decorate('authenticate', async (request, reply) => {
  try {
    await request.jwtVerify();
  } catch {
    reply.status(401).send({ error: 'Unauthorized' });
  }
});

app.get('/health', async () => {
  let dbOk = false;
  let redisOk = false;

  try {
    await prisma.$queryRaw`SELECT 1`;
    dbOk = true;
  } catch {
    dbOk = false;
  }

  try {
    await connectRedis();
    const pong = await import('./lib/redis.js').then((m) => m.redis.ping());
    redisOk = pong === 'PONG';
  } catch {
    redisOk = false;
  }

  const ok = dbOk && redisOk;
  return {
    status: ok ? 'ok' : 'degraded',
    db: dbOk,
    redis: redisOk,
    timestamp: new Date().toISOString(),
  };
});

await app.register(authRoutes);
await app.register(workspaceRoutes);
await app.register(projectRoutes);
await app.register(taskRoutes);

try {
  await connectRedis();
  await app.listen({ port: PORT, host: '0.0.0.0' });
  console.log(`API running on http://localhost:${PORT}`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
