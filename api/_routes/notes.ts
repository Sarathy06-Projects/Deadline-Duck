import { Hono } from 'hono';
import { z } from 'zod';
import { createNoteSchema, updateNoteSchema } from '@app/shared';
import { requireAuth, type AppVariables } from '../_middleware/auth.js';
import {
  convertNoteToTask,
  createNote,
  deleteNote,
  listNotes,
  updateNote,
} from '../_services/notes.service.js';
import { created, ok } from '../_utils/response.js';
import { validate, validateJson, validateQuery } from '../_validators/request.js';

const noteParamSchema = z.object({
  id: z.string().uuid('Invalid note ID'),
});

const noteQuerySchema = z.object({
  folder: z.string().trim().max(48).optional(),
  search: z.string().trim().max(100).optional(),
});

export const noteRoutes = new Hono<{ Variables: AppVariables }>();

noteRoutes.use('*', requireAuth);

noteRoutes.get('/', validateQuery(noteQuerySchema), async (c) => {
  const authUser = c.get('authUser');
  const query = c.req.valid('query');
  const items = await listNotes(authUser.id, query);
  c.header('Cache-Control', 'private, no-store');
  return ok(c, items);
});

noteRoutes.post('/', validateJson(createNoteSchema), async (c) => {
  const authUser = c.get('authUser');
  const body = c.req.valid('json');
  const note = await createNote(authUser.id, body);
  return created(c, { note });
});

noteRoutes.patch(
  '/:id',
  validate('param', noteParamSchema),
  validateJson(updateNoteSchema),
  async (c) => {
    const authUser = c.get('authUser');
    const { id } = c.req.valid('param');
    const body = c.req.valid('json');
    const note = await updateNote(authUser.id, id, body);
    return ok(c, { note });
  },
);

noteRoutes.post('/:id/convert-to-task', validate('param', noteParamSchema), async (c) => {
  const authUser = c.get('authUser');
  const { id } = c.req.valid('param');
  const result = await convertNoteToTask(authUser.id, id);
  return created(c, result);
});

noteRoutes.delete('/:id', validate('param', noteParamSchema), async (c) => {
  const authUser = c.get('authUser');
  const { id } = c.req.valid('param');
  await deleteNote(authUser.id, id);
  return ok(c, { deleted: true, id });
});
