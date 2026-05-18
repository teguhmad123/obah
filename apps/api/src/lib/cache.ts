import { redis } from './redis.js';

const DEFAULT_TTL = 120;

export async function cacheGet<T>(key: string): Promise<T | null> {
  const raw = await redis.get(key);
  if (!raw) return null;
  return JSON.parse(raw) as T;
}

export async function cacheSet(key: string, value: unknown, ttl = DEFAULT_TTL): Promise<void> {
  await redis.setex(key, ttl, JSON.stringify(value));
}

export async function cacheDel(...keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  await redis.del(...keys);
}

export async function cacheDelPattern(pattern: string): Promise<void> {
  const stream = redis.scanStream({ match: pattern, count: 100 });
  const keys: string[] = [];
  for await (const batch of stream) {
    keys.push(...(batch as string[]));
  }
  if (keys.length > 0) {
    await redis.del(...keys);
  }
}

export const cacheKeys = {
  workspaces: (userId: string) => `workspaces:${userId}`,
  tasks: (projectId: string) => `tasks:project:${projectId}`,
  tasksPrefix: (projectId: string) => `tasks:project:${projectId}*`,
};
