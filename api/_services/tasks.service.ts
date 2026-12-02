import { and, asc, count, desc, eq, ilike, inArray, or } from 'drizzle-orm';
import { getDb, goals, tasks, taskSubtasks, withTransaction } from '@app/database';
import {
  TASK_XP_BY_PRIORITY,
  type CreateTaskInput,
  type PaginationMeta,
  type SubtaskItem,
  type TaskItem,
  type TaskQuery,
  type TaskRecurrence,
  type UpdateTaskInput,
  type UserProgress,
} from '@app/shared';
import { NotFoundError } from '../_middleware/errorHandler.js';
import { awardUserXp } from './gamification.service.js';

function mapSubtask(row: typeof taskSubtasks.$inferSelect): SubtaskItem {
  return {
    id: row.id,
    taskId: row.taskId,
    title: row.title,
    isCompleted: row.isCompleted,
    sortOrder: row.sortOrder,
  };
}

export function mapTask(
  row: typeof tasks.$inferSelect,
  subtasksList: SubtaskItem[] = [],
): TaskItem {
  return {
    id: row.id,
    userId: row.userId,
    goalId: row.goalId,
    title: row.title,
    description: row.description,
    status: row.status,
    priority: row.priority,
    energyLevel: row.energyLevel,
    category: row.category,
    tags: Array.isArray(row.tags) ? row.tags : [],
    dueDate: row.dueDate ? row.dueDate.toISOString() : null,
    scheduledStart: row.scheduledStart ? row.scheduledStart.toISOString() : null,
    scheduledEnd: row.scheduledEnd ? row.scheduledEnd.toISOString() : null,
    estimatedMinutes: row.estimatedMinutes,
    recurrence: row.recurrence,
    isMyDay: row.isMyDay,
    postponeCount: row.postponeCount,
    xpAwarded: row.xpAwarded,
    completedAt: row.completedAt ? row.completedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    subtasks: subtasksList,
  };
}

function advanceDateByRecurrence(baseDate: Date, recurrence: TaskRecurrence): Date {
  const next = new Date(baseDate);
  if (recurrence === 'daily') {
    next.setUTCDate(next.getUTCDate() + 1);
  } else if (recurrence === 'weekly') {
    next.setUTCDate(next.getUTCDate() + 7);
  } else if (recurrence === 'monthly') {
    next.setUTCMonth(next.getUTCMonth() + 1);
  }
  return next;
}

export async function listTasks(
  userId: string,
  query: TaskQuery,
): Promise<{ items: TaskItem[]; pagination: PaginationMeta }> {
  const db = getDb();
  const offset = (query.page - 1) * query.limit;

  const conditions = [eq(tasks.userId, userId)];
  if (query.status !== 'all') {
    conditions.push(eq(tasks.status, query.status));
  }
  if (query.priority !== 'all') {
    conditions.push(eq(tasks.priority, query.priority));
  }
  if (query.category) {
    conditions.push(eq(tasks.category, query.category));
  }
  if (query.myDayOnly) {
    conditions.push(eq(tasks.isMyDay, true));
  }
  if (query.goalId) {
    conditions.push(eq(tasks.goalId, query.goalId));
  }
  if (query.search) {
    const pattern = `%${query.search}%`;
    const searchCond = or(ilike(tasks.title, pattern), ilike(tasks.description, pattern));
    if (searchCond) conditions.push(searchCond);
  }

  const whereClause = and(...conditions);

  const [countRows, taskRows] = await Promise.all([
    db.select({ total: count() }).from(tasks).where(whereClause),
    db
      .select()
      .from(tasks)
      .where(whereClause)
      .orderBy(asc(tasks.status), desc(tasks.createdAt))
      .limit(query.limit)
      .offset(offset),
  ]);

  const taskIds = taskRows.map((t) => t.id);
  const subtaskRows =
    taskIds.length > 0
      ? await db
          .select()
          .from(taskSubtasks)
          .where(inArray(taskSubtasks.taskId, taskIds))
          .orderBy(asc(taskSubtasks.sortOrder), asc(taskSubtasks.createdAt))
      : [];

  const subtasksByTask = new Map<string, SubtaskItem[]>();
  for (const row of subtaskRows) {
    const list = subtasksByTask.get(row.taskId) ?? [];
    list.push(mapSubtask(row));
    subtasksByTask.set(row.taskId, list);
  }

  const total = Number(countRows[0]?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / query.limit));

  return {
    items: taskRows.map((row) => mapTask(row, subtasksByTask.get(row.id) ?? [])),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages,
      hasNextPage: query.page < totalPages,
      hasPreviousPage: query.page > 1,
    },
  };
}

export async function createTask(userId: string, input: CreateTaskInput): Promise<TaskItem> {
  if (input.goalId) {
    const db = getDb();
    const [goal] = await db
      .select({ id: goals.id })
      .from(goals)
      .where(and(eq(goals.id, input.goalId), eq(goals.userId, userId)))
      .limit(1);
    if (!goal) {
      throw new NotFoundError('Linked goal not found');
    }
  }

  return withTransaction(async (tx) => {
    const [created] = await tx
      .insert(tasks)
      .values({
        userId,
        goalId: input.goalId ?? null,
        title: input.title.trim(),
        description: input.description?.trim() || null,
        priority: input.priority,
        energyLevel: input.energyLevel,
        category: input.category.trim(),
        tags: input.tags,
        dueDate: input.dueDate ? new Date(input.dueDate) : null,
        scheduledStart: input.scheduledStart ? new Date(input.scheduledStart) : null,
        scheduledEnd: input.scheduledEnd ? new Date(input.scheduledEnd) : null,
        estimatedMinutes: input.estimatedMinutes,
        recurrence: input.recurrence,
        isMyDay: input.isMyDay,
      })
      .returning();

    if (!created) {
      throw new Error('Failed to create task');
    }

    let createdSubtasks: SubtaskItem[] = [];
    if (input.subtasks && input.subtasks.length > 0) {
      const insertedSubs = await tx
        .insert(taskSubtasks)
        .values(
          input.subtasks.map((s, idx) => ({
            taskId: created.id,
            userId,
            title: s.title.trim(),
            sortOrder: idx,
          })),
        )
        .returning();
      createdSubtasks = insertedSubs.map(mapSubtask);
    }

    return mapTask(created, createdSubtasks);
  });
}

export async function updateTask(
  userId: string,
  taskId: string,
  input: UpdateTaskInput,
): Promise<TaskItem> {
  const db = getDb();
  const [existing] = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, taskId), eq(tasks.userId, userId)))
    .limit(1);

  if (!existing) {
    throw new NotFoundError('Task not found');
  }

  if (input.goalId) {
    const [goal] = await db
      .select({ id: goals.id })
      .from(goals)
      .where(and(eq(goals.id, input.goalId), eq(goals.userId, userId)))
      .limit(1);
    if (!goal) {
      throw new NotFoundError('Linked goal not found');
    }
  }

  const updates: Partial<typeof tasks.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (input.title !== undefined) updates.title = input.title.trim();
  if (input.description !== undefined) updates.description = input.description?.trim() ?? null;
  if (input.priority !== undefined) updates.priority = input.priority;
  if (input.energyLevel !== undefined) updates.energyLevel = input.energyLevel;
  if (input.category !== undefined) updates.category = input.category.trim();
  if (input.tags !== undefined) updates.tags = input.tags;
  if (input.dueDate !== undefined) {
    updates.dueDate = input.dueDate ? new Date(input.dueDate) : null;
  }
  if (input.scheduledStart !== undefined) {
    updates.scheduledStart = input.scheduledStart ? new Date(input.scheduledStart) : null;
  }
  if (input.scheduledEnd !== undefined) {
    updates.scheduledEnd = input.scheduledEnd ? new Date(input.scheduledEnd) : null;
  }
  if (input.estimatedMinutes !== undefined) updates.estimatedMinutes = input.estimatedMinutes;
  if (input.recurrence !== undefined) updates.recurrence = input.recurrence;
  if (input.isMyDay !== undefined) updates.isMyDay = input.isMyDay;
  if (input.goalId !== undefined) updates.goalId = input.goalId;

  if (input.postponeByDays !== undefined) {
    const anchor = existing.dueDate ?? new Date();
    const nextDue = new Date(anchor);
    nextDue.setUTCDate(nextDue.getUTCDate() + input.postponeByDays);
    updates.dueDate = nextDue;
    updates.postponeCount = existing.postponeCount + 1;
  }

  const [updated] = await db
    .update(tasks)
    .set(updates)
    .where(and(eq(tasks.id, taskId), eq(tasks.userId, userId)))
    .returning();

  if (!updated) {
    throw new NotFoundError('Task not found');
  }

  const subtaskRows = await db
    .select()
    .from(taskSubtasks)
    .where(eq(taskSubtasks.taskId, taskId))
    .orderBy(asc(taskSubtasks.sortOrder));

  return mapTask(updated, subtaskRows.map(mapSubtask));
}

export async function toggleTaskCompletion(
  userId: string,
  taskId: string,
): Promise<{ task: TaskItem; nextOccurrence: TaskItem | null; xpEarned: number; progress: UserProgress }> {
  return withTransaction(async (tx) => {
    const [existing] = await tx
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, taskId), eq(tasks.userId, userId)))
      .limit(1);

    if (!existing) {
      throw new NotFoundError('Task not found');
    }

    const completing = existing.status === 'pending';
    const now = new Date();
    const reward = TASK_XP_BY_PRIORITY[existing.priority];
    const shouldAwardXp = completing && existing.xpAwarded === 0;
    const xpEarned = shouldAwardXp ? reward : 0;

    const [updated] = await tx
      .update(tasks)
      .set({
        status: completing ? 'completed' : 'pending',
        completedAt: completing ? now : null,
        xpAwarded: shouldAwardXp ? reward : existing.xpAwarded,
        updatedAt: now,
      })
      .where(and(eq(tasks.id, taskId), eq(tasks.userId, userId)))
      .returning();

    if (!updated) {
      throw new NotFoundError('Task not found');
    }

    let nextOccurrence: TaskItem | null = null;
    if (completing && existing.recurrence !== 'none' && existing.xpAwarded === 0) {
      const nextDue = advanceDateByRecurrence(existing.dueDate ?? now, existing.recurrence);
      const [spawned] = await tx
        .insert(tasks)
        .values({
          userId,
          goalId: existing.goalId,
          title: existing.title,
          description: existing.description,
          priority: existing.priority,
          energyLevel: existing.energyLevel,
          category: existing.category,
          tags: existing.tags,
          dueDate: nextDue,
          estimatedMinutes: existing.estimatedMinutes,
          recurrence: existing.recurrence,
          isMyDay: existing.recurrence === 'daily',
        })
        .returning();
      if (spawned) {
        nextOccurrence = mapTask(spawned, []);
      }
    }

    const progress = await awardUserXp(tx, userId, xpEarned);
    const subtaskRows = await tx
      .select()
      .from(taskSubtasks)
      .where(eq(taskSubtasks.taskId, taskId))
      .orderBy(asc(taskSubtasks.sortOrder));

    return {
      task: mapTask(updated, subtaskRows.map(mapSubtask)),
      nextOccurrence,
      xpEarned,
      progress,
    };
  });
}

export async function addSubtask(
  userId: string,
  taskId: string,
  title: string,
): Promise<SubtaskItem> {
  const db = getDb();
  const [task] = await db
    .select({ id: tasks.id })
    .from(tasks)
    .where(and(eq(tasks.id, taskId), eq(tasks.userId, userId)))
    .limit(1);
  if (!task) {
    throw new NotFoundError('Task not found');
  }

  const [created] = await db
    .insert(taskSubtasks)
    .values({
      taskId,
      userId,
      title: title.trim(),
    })
    .returning();

  if (!created) {
    throw new Error('Failed to create subtask');
  }
  return mapSubtask(created);
}

export async function toggleSubtask(userId: string, subtaskId: string): Promise<SubtaskItem> {
  const db = getDb();
  const [existing] = await db
    .select()
    .from(taskSubtasks)
    .where(and(eq(taskSubtasks.id, subtaskId), eq(taskSubtasks.userId, userId)))
    .limit(1);
  if (!existing) {
    throw new NotFoundError('Subtask not found');
  }

  const [updated] = await db
    .update(taskSubtasks)
    .set({
      isCompleted: !existing.isCompleted,
      updatedAt: new Date(),
    })
    .where(and(eq(taskSubtasks.id, subtaskId), eq(taskSubtasks.userId, userId)))
    .returning();

  if (!updated) {
    throw new NotFoundError('Subtask not found');
  }
  return mapSubtask(updated);
}

export async function deleteTask(userId: string, taskId: string): Promise<void> {
  const db = getDb();
  const deleted = await db
    .delete(tasks)
    .where(and(eq(tasks.id, taskId), eq(tasks.userId, userId)))
    .returning({ id: tasks.id });

  if (deleted.length === 0) {
    throw new NotFoundError('Task not found');
  }
}
