import type { FastifyRequest } from 'fastify';

export type JwtPayload = {
  sub: string;
  email: string;
};

export function getUserId(request: FastifyRequest): string {
  const payload = request.user as JwtPayload;
  return payload.sub;
}

export async function ensureWorkspaceAccess(
  userId: string,
  workspaceId: string,
  prisma: import('@prisma/client').PrismaClient,
) {
  const member = await prisma.workspaceMember.findUnique({
    where: { userId_workspaceId: { userId, workspaceId } },
  });
  if (!member) {
    const err = new Error('Workspace not found or access denied');
    (err as Error & { statusCode: number }).statusCode = 404;
    throw err;
  }
  return member;
}
