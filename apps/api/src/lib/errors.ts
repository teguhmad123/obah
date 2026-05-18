export function sendError(
  reply: { status: (code: number) => { send: (body: unknown) => unknown } },
  statusCode: number,
  message: string,
) {
  return reply.status(statusCode).send({ error: message });
}
