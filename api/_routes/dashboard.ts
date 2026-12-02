import { Hono } from 'hono';
import { requireAuth, type AppVariables } from '../_middleware/auth.js';
import { getInsights, getOverview } from '../_services/dashboard.service.js';
import { ok } from '../_utils/response.js';

export const dashboardRoutes = new Hono<{ Variables: AppVariables }>();

dashboardRoutes.use('*', requireAuth);

dashboardRoutes.get('/overview', async (c) => {
  const authUser = c.get('authUser');
  const payload = await getOverview(authUser.id);
  c.header('Cache-Control', 'private, no-store');
  return ok(c, payload);
});

dashboardRoutes.get('/insights', async (c) => {
  const authUser = c.get('authUser');
  const payload = await getInsights(authUser.id);
  c.header('Cache-Control', 'private, no-store');
  return ok(c, payload);
});
