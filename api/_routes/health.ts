import { Hono } from 'hono';
import { checkDatabaseHealth } from '@app/database';
import type { HealthPayload } from '@app/shared';
import { getServerEnv } from '../_utils/env.js';
import { ok } from '../_utils/response.js';

export const healthRoutes = new Hono();

healthRoutes.get('/', async (c) => {
  const env = getServerEnv();
  const database = await checkDatabaseHealth();
  const isDbConfigured = Boolean(env.DATABASE_URL);
  const status = !isDbConfigured || database.connected ? 'ok' : 'degraded';

  const payload: HealthPayload = {
    status,
    environment: env.APP_ENV,
    timestamp: new Date().toISOString(),
    database,
  };

  return ok(c, payload, status === 'ok' ? 200 : 503);
});
