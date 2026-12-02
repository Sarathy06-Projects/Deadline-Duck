import { and, desc, eq, ilike, or } from 'drizzle-orm';
import { getDb, notes, tasks, withTransaction } from '@app/database';
import type { CreateNoteInput, NoteItem, TaskItem, UpdateNoteInput } from '@app/shared';
import { NotFoundError } from '../_middleware/errorHandler.js';
import { mapTask } from './tasks.service.js';

function mapNote(row: typeof notes.$inferSelect): NoteItem {
  return {
    id: row.id,
    userId: row.userId,
    linkedTaskId: row.linkedTaskId,
    title: row.title,
    content: row.content,
    folder: row.folder,
    tags: Array.isArray(row.tags) ? row.tags : [],
    isPinned: row.isPinned,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listNotes(
  userId: string,
  filters?: { folder?: string; search?: string },
): Promise<NoteItem[]> {
  const db = getDb();
  const conditions = [eq(notes.userId, userId)];
  if (filters?.folder && filters.folder !== 'All') {
    conditions.push(eq(notes.folder, filters.folder));
  }
  if (filters?.search) {
    const pattern = `%${filters.search}%`;
    const cond = or(ilike(notes.title, pattern), ilike(notes.content, pattern));
    if (cond) conditions.push(cond);
  }

  const rows = await db
    .select()
    .from(notes)
    .where(and(...conditions))
    .orderBy(desc(notes.isPinned), desc(notes.updatedAt))
    .limit(100);

  return rows.map(mapNote);
}

export async function createNote(userId: string, input: CreateNoteInput): Promise<NoteItem> {
  const db = getDb();
  const [created] = await db
    .insert(notes)
    .values({
      userId,
      title: input.title.trim(),
      content: input.content,
      folder: input.folder.trim(),
      tags: input.tags,
      isPinned: input.isPinned,
      linkedTaskId: input.linkedTaskId ?? null,
    })
    .returning();

  if (!created) {
    throw new Error('Failed to create note');
  }
  return mapNote(created);
}

export async function updateNote(
  userId: string,
  noteId: string,
  input: UpdateNoteInput,
): Promise<NoteItem> {
  const db = getDb();
  const updates: Partial<typeof notes.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (input.title !== undefined) updates.title = input.title.trim();
  if (input.content !== undefined) updates.content = input.content;
  if (input.folder !== undefined) updates.folder = input.folder.trim();
  if (input.tags !== undefined) updates.tags = input.tags;
  if (input.isPinned !== undefined) updates.isPinned = input.isPinned;
  if (input.linkedTaskId !== undefined) updates.linkedTaskId = input.linkedTaskId;

  const [updated] = await db
    .update(notes)
    .set(updates)
    .where(and(eq(notes.id, noteId), eq(notes.userId, userId)))
    .returning();

  if (!updated) {
    throw new NotFoundError('Note not found');
  }
  return mapNote(updated);
}

export async function convertNoteToTask(
  userId: string,
  noteId: string,
): Promise<{ note: NoteItem; task: TaskItem }> {
  return withTransaction(async (tx) => {
    const [note] = await tx
      .select()
      .from(notes)
      .where(and(eq(notes.id, noteId), eq(notes.userId, userId)))
      .limit(1);

    if (!note) {
      throw new NotFoundError('Note not found');
    }

    const [createdTask] = await tx
      .insert(tasks)
      .values({
        userId,
        title: note.title,
        description: note.content || null,
        priority: 'medium',
        energyLevel: 'medium',
        category: note.folder || 'Inbox',
        tags: note.tags,
        isMyDay: true,
      })
      .returning();

    if (!createdTask) {
      throw new Error('Failed to convert note into task');
    }

    const [updatedNote] = await tx
      .update(notes)
      .set({
        linkedTaskId: createdTask.id,
        updatedAt: new Date(),
      })
      .where(eq(notes.id, noteId))
      .returning();

    return {
      note: mapNote(updatedNote ?? note),
      task: mapTask(createdTask, []),
    };
  });
}

export async function deleteNote(userId: string, noteId: string): Promise<void> {
  const db = getDb();
  const deleted = await db
    .delete(notes)
    .where(and(eq(notes.id, noteId), eq(notes.userId, userId)))
    .returning({ id: notes.id });

  if (deleted.length === 0) {
    throw new NotFoundError('Note not found');
  }
}
