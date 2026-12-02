import { Hono } from 'hono';
import { z } from 'zod';
import { createGoalSchema, createMilestoneSchema, updateGoalSchema } from '@app/shared';
import { requireAuth, type AppVariables } from '../_middleware/auth.js';
import {
  addGoalMilestone,
  createGoal,
  deleteGoal,
  listGoals,
  toggleGoalMilestone,
  updateGoal,
} from '../_services/goals.service.js';
import { created, ok } from '../_utils/response.js';
import { validate, validateJson } from '../_validators/request.js';

const goalParamSchema = z.object({
  id: z.string().uuid('Invalid goal ID'),
});

const milestoneParamSchema = z.object({
  milestoneId: z.string().uuid('Invalid milestone ID'),
});

export const goalRoutes = new Hono<{ Variables: AppVariables }>();

goalRoutes.use('*', requireAuth);

goalRoutes.get('/', async (c) => {
  const authUser = c.get('authUser');
  const items = await listGoals(authUser.id);
  c.header('Cache-Control', 'private, no-store');
  return ok(c, items);
});

goalRoutes.post('/', validateJson(createGoalSchema), async (c) => {
  const authUser = c.get('authUser');
  const body = c.req.valid('json');
  const goal = await createGoal(authUser.id, body);
  return created(c, { goal });
});

goalRoutes.patch(
  '/:id',
  validate('param', goalParamSchema),
  validateJson(updateGoalSchema),
  async (c) => {
    const authUser = c.get('authUser');
    const { id } = c.req.valid('param');
    const body = c.req.valid('json');
    const goal = await updateGoal(authUser.id, id, body);
    return ok(c, { goal });
  },
);

goalRoutes.post(
  '/:id/milestones',
  validate('param', goalParamSchema),
  validateJson(createMilestoneSchema),
  async (c) => {
    const authUser = c.get('authUser');
    const { id } = c.req.valid('param');
    const { title } = c.req.valid('json');
    const milestone = await addGoalMilestone(authUser.id, id, title);
    return created(c, { milestone });
  },
);

goalRoutes.patch('/milestones/:milestoneId/toggle', validate('param', milestoneParamSchema), async (c) => {
  const authUser = c.get('authUser');
  const { milestoneId } = c.req.valid('param');
  const result = await toggleGoalMilestone(authUser.id, milestoneId);
  return ok(c, result);
});

goalRoutes.delete('/:id', validate('param', goalParamSchema), async (c) => {
  const authUser = c.get('authUser');
  const { id } = c.req.valid('param');
  await deleteGoal(authUser.id, id);
  return ok(c, { deleted: true, id });
});
