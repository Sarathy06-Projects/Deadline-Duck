import { Hono } from 'hono';
import { z } from 'zod';
import { createHabitSchema, toggleHabitSchema, updateHabitSchema } from '@app/shared';
import { requireAuth, type AppVariables } from '../_middleware/auth.js';
import {
  createHabit,
  deleteHabit,
  listHabits,
  toggleHabitCompletion,
  updateHabit,
} from '../_services/habits.service.js';
import { created, ok } from '../_utils/response.js';
import { validate, validateJson } from '../_validators/request.js';

const habitParamSchema = z.object({
  id: z.string().uuid('Invalid habit ID'),
});

export const habitRoutes = new Hono<{ Variables: AppVariables }>();

habitRoutes.use('*', requireAuth);

habitRoutes.get('/', async (c) => {
  const authUser = c.get('authUser');
  const items = await listHabits(authUser.id);
  c.header('Cache-Control', 'private, no-store');
  return ok(c, items);
});

habitRoutes.post('/', validateJson(createHabitSchema), async (c) => {
  const authUser = c.get('authUser');
  const body = c.req.valid('json');
  const habit = await createHabit(authUser.id, body);
  return created(c, { habit });
});

habitRoutes.patch(
  '/:id',
  validate('param', habitParamSchema),
  validateJson(updateHabitSchema),
  async (c) => {
    const authUser = c.get('authUser');
    const { id } = c.req.valid('param');
    const body = c.req.valid('json');
    const habit = await updateHabit(authUser.id, id, body);
    return ok(c, { habit });
  },
);

habitRoutes.post(
  '/:id/toggle',
  validate('param', habitParamSchema),
  validateJson(toggleHabitSchema),
  async (c) => {
    const authUser = c.get('authUser');
    const { id } = c.req.valid('param');
    const { date } = c.req.valid('json');
    const result = await toggleHabitCompletion(authUser.id, id, date);
    return ok(c, result);
  },
);

habitRoutes.delete('/:id', validate('param', habitParamSchema), async (c) => {
  const authUser = c.get('authUser');
  const { id } = c.req.valid('param');
  await deleteHabit(authUser.id, id);
  return ok(c, { deleted: true, id });
});
