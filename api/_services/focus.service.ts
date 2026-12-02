import { and, desc, eq } from 'drizzle-orm';
import { focusSessions, getDb, tasks, withTransaction } from '@app/database';
import type {
  CompleteFocusSessionInput,
  FocusSessionItem,
  StartFocusSessionInput,
  UserProgress,
} from '@app/shared';
import { BadRequestError, NotFoundError } from '../_middleware/errorHandler.js';
import { awardUserXp, getIsoDateString } from './gamification.service.js';

function mapFocusSession(
  row: typeof focusSessions.$inferSelect,
  taskTitle: string | null = null,
): FocusSessionItem {
  return {
    id: row.id,
    userId: row.userId,
    taskId: row.taskId,
    taskTitle,
    mode: row.mode,
    plannedMinutes: row.plannedMinutes,
    actualMinutes: row.actualMinutes,
    distractionsCount: row.distractionsCount,
    xpEarned: row.xpEarned,
    status: row.status,
    startedAt: row.startedAt.toISOString(),
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
  };
}

export async function listFocusSessions(userId: string): Promise<{
  sessions: FocusSessionItem[];
  todayMinutes: number;
  weeklyMinutes: number;
  completedSessionsCount: number;
}> {
  const db = getDb();
  const rows = await db
    .select({
      session: focusSessions,
      taskTitle: tasks.title,
    })
    .from(focusSessions)
    .leftJoin(tasks, eq(focusSessions.taskId, tasks.id))
    .where(eq(focusSessions.userId, userId))
    .orderBy(desc(focusSessions.startedAt))
    .limit(30);

  const today = getIsoDateString();
  const weekAgo = new Date();
  weekAgo.setUTCDate(weekAgo.getUTCDate() - 7);

  let todayMinutes = 0;
  let weeklyMinutes = 0;
  let completedSessionsCount = 0;

  for (const row of rows) {
    if (row.session.status === 'completed' && row.session.mode === 'focus') {
      completedSessionsCount += 1;
      const startedDay = getIsoDateString(row.session.startedAt);
      if (startedDay === today) {
        todayMinutes += row.session.actualMinutes;
      }
      if (row.session.startedAt >= weekAgo) {
        weeklyMinutes += row.session.actualMinutes;
      }
    }
  }

  return {
    sessions: rows.map((r) => mapFocusSession(r.session, r.taskTitle ?? null)),
    todayMinutes,
    weeklyMinutes,
    completedSessionsCount,
  };
}

export async function startFocusSession(
  userId: string,
  input: StartFocusSessionInput,
): Promise<FocusSessionItem> {
  const db = getDb();
  let taskTitle: string | null = null;

  if (input.taskId) {
    const [task] = await db
      .select({ id: tasks.id, title: tasks.title })
      .from(tasks)
      .where(and(eq(tasks.id, input.taskId), eq(tasks.userId, userId)))
      .limit(1);
    if (!task) {
      throw new NotFoundError('Linked task not found');
    }
    taskTitle = task.title;
  }

  const [created] = await db
    .insert(focusSessions)
    .values({
      userId,
      taskId: input.taskId ?? null,
      mode: input.mode,
      plannedMinutes: input.plannedMinutes,
      status: 'active',
    })
    .returning();

  if (!created) {
    throw new Error('Failed to start focus session');
  }

  return mapFocusSession(created, taskTitle);
}

export async function completeFocusSession(
  userId: string,
  sessionId: string,
  input: CompleteFocusSessionInput,
): Promise<{ session: FocusSessionItem; xpEarned: number; progress: UserProgress }> {
  return withTransaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(focusSessions)
      .where(and(eq(focusSessions.id, sessionId), eq(focusSessions.userId, userId)))
      .limit(1);

    if (!existing) {
      throw new NotFoundError('Focus session not found');
    }

    if (existing.status !== 'active') {
      throw new BadRequestError('Focus session is already closed');
    }

    const xpEarned =
      existing.mode === 'focus' && input.status === 'completed'
        ? Math.max(15, Math.min(150, Math.round(Math.max(1, input.actualMinutes) * 1.5)))
        : 0;

    const [updated] = await tx
      .update(focusSessions)
      .set({
        actualMinutes: input.actualMinutes,
        distractionsCount: input.distractionsCount,
        status: input.status,
        xpEarned,
        completedAt: new Date(),
      })
      .where(eq(focusSessions.id, sessionId))
      .returning();

    const progress = await awardUserXp(tx, userId, xpEarned);

    let taskTitle: string | null = null;
    if (existing.taskId) {
      const [task] = await tx
        .select({ title: tasks.title })
        .from(tasks)
        .where(eq(tasks.id, existing.taskId))
        .limit(1);
      taskTitle = task?.title ?? null;
    }

    return {
      session: mapFocusSession(updated ?? existing, taskTitle),
      xpEarned,
      progress,
    };
  });
}
