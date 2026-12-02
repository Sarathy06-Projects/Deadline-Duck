import { Hono } from 'hono';
import { paginationQuerySchema, updateProfileSchema } from '@app/shared';
import { requireAuth, requireRole, type AppVariables } from '../_middleware/auth.js';
import {
  getUserById,
  listUsersPaginated,
  updateUserProfile,
} from '../_services/user.service.js';
import { ok } from '../_utils/response.js';
import { validateJson, validateQuery } from '../_validators/request.js';

export const userRoutes = new Hono<{ Variables: AppVariables }>();

userRoutes.use('*', requireAuth);

userRoutes.get('/me', async (c) => {
  const authUser = c.get('authUser');
  const user = await getUserById(authUser.id);

  c.header('Cache-Control', 'private, no-store');
  return ok(c, { user });
});

userRoutes.patch('/me', validateJson(updateProfileSchema), async (c) => {
  const authUser = c.get('authUser');
  const body = c.req.valid('json');
  const user = await updateUserProfile(authUser.id, body);

  c.header('Cache-Control', 'private, no-store');
  return ok(c, { user });
});

userRoutes.get(
  '/',
  requireRole('admin'),
  validateQuery(paginationQuerySchema),
  async (c) => {
    const query = c.req.valid('query');
    const result = await listUsersPaginated({
      page: query.page,
      limit: query.limit,
      search: query.search,
    });

    c.header('Cache-Control', 'private, no-store');
    return ok(c, result.items, 200, { pagination: result.pagination });
  },
);
