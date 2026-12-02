import { Hono } from 'hono';
import { z } from 'zod';
import { completeFocusSessionSchema, startFocusSessionSchema } from '@app/shared';
import { requireAuth, type AppVariables } from '../_middleware/auth.js';
import {
  completeFocusSession,
  listFocusSessions,
  startFocusSession,
} from '../_services/focus.service.js';
import { created, ok } from '../_utils/response.js';
import { validate, validateJson } from '../_validators/request.js';

const sessionParamSchema = z.object({
  id: z.string().uuid('Invalid focus session ID'),
});

export const focusRoutes = new Hono<{ Variables: AppVariables }>();

focusRoutes.use('*', requireAuth);

focusRoutes.get('/', async (c) => {
  const authUser = c.get('authUser');
  const result = await listFocusSessions(authUser.id);
  c.header('Cache-Control', 'private, no-store');
  return ok(c, result);
});

focusRoutes.post('/start', validateJson(startFocusSessionSchema), async (c) => {
  const authUser = c.get('authUser');
  const body = c.req.valid('json');
  const session = await startFocusSession(authUser.id, body);
  return created(c, { session });
});

focusRoutes.post(
  '/:id/complete',
  validate('param', sessionParamSchema),
  validateJson(completeFocusSessionSchema),
  async (c) => {
    const authUser = c.get('authUser');
    const { id } = c.req.valid('param');
    const body = c.req.valid('json');
    const result = await completeFocusSession(authUser.id, id, body);
    return ok(c, result);
  },
);
