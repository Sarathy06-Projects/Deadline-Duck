import type { MiddlewareHandler } from 'hono';
import { getServerEnv } from '../_utils/env.js';

export const securityHeadersMiddleware: MiddlewareHandler = async (c, next) => {
  await next();

  c.header('X-Content-Type-Options', 'nosniff');
  c.header('X-Frame-Options', 'DENY');
  c.header('Referrer-Policy', 'strict-origin-when-cross-origin');
  c.header('X-DNS-Prefetch-Control', 'off');
  c.header('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  const env = getServerEnv();
  if (env.APP_ENV === 'production' || env.APP_ENV === 'preview') {
    c.header('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }
};
