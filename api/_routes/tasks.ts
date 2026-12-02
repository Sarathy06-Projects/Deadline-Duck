import { Hono } from 'hono';
import { z } from 'zod';
import {
  createTaskSchema,
  subtaskInputSchema,
  taskQuerySchema,
  updateTaskSchema,
} from '@app/shared';
import { requireAuth, type AppVariables } from '../_middleware/auth.js';
import {
  addSubtask,
  createTask,
  deleteTask,
  listTasks,
  toggleSubtask,
  toggleTaskCompletion,
  updateTask,
} from '../_services/tasks.service.js';
import { created, ok } from '../_utils/response.js';
import { validate, validateJson, validateQuery } from '../_validators/request.js';

const uuidParamSchema = z.object({
  id: z.string().uuid('Invalid task ID'),
});

const subtaskParamSchema = z.object({
  subtaskId: z.string().uuid('Invalid subtask ID'),
});

export const taskRoutes = new Hono<{ Variables: AppVariables }>();

taskRoutes.use('*', requireAuth);

taskRoutes.get('/', validateQuery(taskQuerySchema), async (c) => {
  const authUser = c.get('authUser');
  const query = c.req.valid('query');
  const result = await listTasks(authUser.id, query);
  c.header('Cache-Control', 'private, no-store');
  return ok(c, result.items, 200, { pagination: result.pagination });
});

taskRoutes.post('/', validateJson(createTaskSchema), async (c) => {
  const authUser = c.get('authUser');
  const body = c.req.valid('json');
  const task = await createTask(authUser.id, body);
  return created(c, { task });
});

taskRoutes.patch(
  '/:id',
  validate('param', uuidParamSchema),
  validateJson(updateTaskSchema),
  async (c) => {
    const authUser = c.get('authUser');
    const { id } = c.req.valid('param');
    const body = c.req.valid('json');
    const task = await updateTask(authUser.id, id, body);
    return ok(c, { task });
  },
);

taskRoutes.post('/:id/toggle', validate('param', uuidParamSchema), async (c) => {
  const authUser = c.get('authUser');
  const { id } = c.req.valid('param');
  const result = await toggleTaskCompletion(authUser.id, id);
  return ok(c, result);
});

taskRoutes.post(
  '/:id/subtasks',
  validate('param', uuidParamSchema),
  validateJson(subtaskInputSchema),
  async (c) => {
    const authUser = c.get('authUser');
    const { id } = c.req.valid('param');
    const { title } = c.req.valid('json');
    const subtask = await addSubtask(authUser.id, id, title);
    return created(c, { subtask });
  },
);

taskRoutes.patch('/subtasks/:subtaskId/toggle', validate('param', subtaskParamSchema), async (c) => {
  const authUser = c.get('authUser');
  const { subtaskId } = c.req.valid('param');
  const subtask = await toggleSubtask(authUser.id, subtaskId);
  return ok(c, { subtask });
});

taskRoutes.delete('/:id', validate('param', uuidParamSchema), async (c) => {
  const authUser = c.get('authUser');
  const { id } = c.req.valid('param');
  await deleteTask(authUser.id, id);
  return ok(c, { deleted: true, id });
});
