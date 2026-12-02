import type { MiddlewareHandler } from 'hono';
import { cors } from 'hono/cors';
import { getServerEnv } from '../_utils/env.js';

export const corsMiddleware: MiddlewareHandler = async (c, next) => {
  const env = getServerEnv();

  const handler = cors({
    origin: (origin) => {
      // Native mobile apps (Android/iOS) do not send a browser Origin header.
      if (!origin) {
        return null;
      }
      if (env.CORS_ORIGINS.includes(origin)) {
        return origin;
      }
      return null;
    },
    allowMethods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowHeaders: [
      'Content-Type',
      'Authorization',
      'X-Client-Platform',
      'X-Request-Id',
      'X-Requested-With',
    ],
    exposeHeaders: ['X-Request-Id', 'X-RateLimit-Limit', 'X-RateLimit-Remaining', 'Retry-After'],
    credentials: true,
    maxAge: 86_400,
  });

  return handler(c, next);
};
