import { randomUUID } from 'node:crypto';
import type { MiddlewareHandler } from 'hono';
import { getServerEnv } from '../_utils/env.js';

const SAFE_REQUEST_ID = /^[A-Za-z0-9_-]{8,64}$/;

export const requestLoggerMiddleware: MiddlewareHandler = async (c, next) => {
  const incomingId = c.req.header('x-request-id');
  const requestId = incomingId && SAFE_REQUEST_ID.test(incomingId) ? incomingId : randomUUID();
  c.set('requestId', requestId);
  c.header('X-Request-Id', requestId);

  const startedAt = Date.now();
  await next();

  const env = getServerEnv();
  if (env.APP_ENV === 'test') {
    return;
  }

  const durationMs = Date.now() - startedAt;
  const authUser = c.get('authUser') as { id: string } | undefined;

  console.info(
    JSON.stringify({
      level: 'info',
      requestId,
      method: c.req.method,
      path: c.req.path,
      status: c.res.status,
      durationMs,
      platform: c.req.header('x-client-platform') ?? 'unknown',
      userId: authUser?.id ?? null,
    }),
  );
};
