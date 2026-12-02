import { and, asc, eq, gte, inArray } from 'drizzle-orm';
import { getDb, goals, habitLogs, habits, withTransaction } from '@app/database';
import type {
  CreateHabitInput,
  HabitItem,
  UpdateHabitInput,
  UserProgress,
} from '@app/shared';
import { NotFoundError } from '../_middleware/errorHandler.js';
import { awardUserXp, getIsoDateString } from './gamification.service.js';

const HABIT_XP_REWARD = 20;

function getPastDates(days: number): string[] {
  const out: string[] = [];
  const base = new Date();
  for (let i = 0; i < days; i += 1) {
    const d = new Date(base);
    d.setUTCDate(base.getUTCDate() - i);
    out.push(getIsoDateString(d));
  }
  return out;
}

function computeStreakFromDates(dateSet: Set<string>, today: string): number {
  let streak = 0;
  const cursor = new Date(`${today}T00:00:00Z`);
  if (!dateSet.has(today)) {
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }

  for (let i = 0; i < 365; i += 1) {
    const iso = getIsoDateString(cursor);
    if (!dateSet.has(iso)) break;
    streak += 1;
    cursor.setUTCDate(cursor.getUTCDate() - 1);
  }
  return streak;
}

export function mapHabit(
  row: typeof habits.$inferSelect,
  recentDates: string[],
  today: string,
): HabitItem {
  const windowDays = 14;
  const uniqueRecent = Array.from(new Set(recentDates));
  const consistencyPct = Math.min(100, Math.round((uniqueRecent.length / windowDays) * 100));

  return {
    id: row.id,
    userId: row.userId,
    goalId: row.goalId,
    title: row.title,
    category: row.category,
    frequency: row.frequency,
    targetPerPeriod: row.targetPerPeriod,
    reminderTime: row.reminderTime,
    currentStreak: row.currentStreak,
    longestStreak: row.longestStreak,
    isActive: row.isActive,
    completedToday: uniqueRecent.includes(today),
    recentDates: uniqueRecent,
    consistencyPct,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listHabits(userId: string): Promise<HabitItem[]> {
  const db = getDb();
  const today = getIsoDateString();
  const windowDates = getPastDates(14);
  const oldestDate = windowDates[windowDates.length - 1] ?? today;

  const habitRows = await db
    .select()
    .from(habits)
    .where(and(eq(habits.userId, userId), eq(habits.isActive, true)))
    .orderBy(asc(habits.createdAt));

  if (habitRows.length === 0) {
    return [];
  }

  const habitIds = habitRows.map((h) => h.id);
  const logRows = await db
    .select()
    .from(habitLogs)
    .where(and(inArray(habitLogs.habitId, habitIds), gte(habitLogs.completedDate, oldestDate)));

  const logsByHabit = new Map<string, string[]>();
  for (const log of logRows) {
    const arr = logsByHabit.get(log.habitId) ?? [];
    arr.push(log.completedDate);
    logsByHabit.set(log.habitId, arr);
  }

  return habitRows.map((row) => mapHabit(row, logsByHabit.get(row.id) ?? [], today));
}

export async function createHabit(userId: string, input: CreateHabitInput): Promise<HabitItem> {
  const db = getDb();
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

  const [created] = await db
    .insert(habits)
    .values({
      userId,
      goalId: input.goalId ?? null,
      title: input.title.trim(),
      category: input.category.trim(),
      frequency: input.frequency,
      targetPerPeriod: input.targetPerPeriod,
      reminderTime: input.reminderTime ?? null,
    })
    .returning();

  if (!created) {
    throw new Error('Failed to create habit');
  }
  return mapHabit(created, [], getIsoDateString());
}

export async function updateHabit(
  userId: string,
  habitId: string,
  input: UpdateHabitInput,
): Promise<HabitItem> {
  const db = getDb();
  const updates: Partial<typeof habits.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (input.title !== undefined) updates.title = input.title.trim();
  if (input.category !== undefined) updates.category = input.category.trim();
  if (input.frequency !== undefined) updates.frequency = input.frequency;
  if (input.targetPerPeriod !== undefined) updates.targetPerPeriod = input.targetPerPeriod;
  if (input.reminderTime !== undefined) updates.reminderTime = input.reminderTime;
  if (input.goalId !== undefined) updates.goalId = input.goalId;
  if (input.isActive !== undefined) updates.isActive = input.isActive;

  const [updated] = await db
    .update(habits)
    .set(updates)
    .where(and(eq(habits.id, habitId), eq(habits.userId, userId)))
    .returning();

  if (!updated) {
    throw new NotFoundError('Habit not found');
  }

  const today = getIsoDateString();
  const oldestDate = getPastDates(14).at(-1) ?? today;
  const logs = await db
    .select()
    .from(habitLogs)
    .where(and(eq(habitLogs.habitId, habitId), gte(habitLogs.completedDate, oldestDate)));

  return mapHabit(
    updated,
    logs.map((l) => l.completedDate),
    today,
  );
}

export async function toggleHabitCompletion(
  userId: string,
  habitId: string,
  targetDate?: string,
): Promise<{ habit: HabitItem; completed: boolean; xpEarned: number; progress: UserProgress }> {
  const dateStr = targetDate ?? getIsoDateString();

  return withTransaction(async (tx) => {
    const [existingHabit] = await tx
      .select()
      .from(habits)
      .where(and(eq(habits.id, habitId), eq(habits.userId, userId)))
      .limit(1);

    if (!existingHabit) {
      throw new NotFoundError('Habit not found');
    }

    const [existingLog] = await tx
      .select()
      .from(habitLogs)
      .where(and(eq(habitLogs.habitId, habitId), eq(habitLogs.completedDate, dateStr)))
      .limit(1);

    let completed: boolean;
    let xpDelta: number;

    if (existingLog) {
      await tx.delete(habitLogs).where(eq(habitLogs.id, existingLog.id));
      completed = false;
      xpDelta = -HABIT_XP_REWARD;
    } else {
      await tx.insert(habitLogs).values({
        habitId,
        userId,
        completedDate: dateStr,
        count: 1,
      });
      completed = true;
      xpDelta = HABIT_XP_REWARD;
    }

    const oldest60 = getPastDates(60).at(-1) ?? dateStr;
    const recentLogs = await tx
      .select()
      .from(habitLogs)
      .where(and(eq(habitLogs.habitId, habitId), gte(habitLogs.completedDate, oldest60)));

    const dateSet = new Set(recentLogs.map((l) => l.completedDate));
    const today = getIsoDateString();
    const newStreak = computeStreakFromDates(dateSet, today);
    const newLongest = Math.max(existingHabit.longestStreak, newStreak);

    const [updatedHabit] = await tx
      .update(habits)
      .set({
        currentStreak: newStreak,
        longestStreak: newLongest,
        updatedAt: new Date(),
      })
      .where(eq(habits.id, habitId))
      .returning();

    const progress = await awardUserXp(tx, userId, xpDelta);
    const recent14Set = new Set(getPastDates(14));
    const recent14 = Array.from(dateSet).filter((d) => recent14Set.has(d));

    return {
      habit: mapHabit(updatedHabit ?? existingHabit, recent14, today),
      completed,
      xpEarned: completed ? HABIT_XP_REWARD : 0,
      progress,
    };
  });
}

export async function deleteHabit(userId: string, habitId: string): Promise<void> {
  const db = getDb();
  const deleted = await db
    .delete(habits)
    .where(and(eq(habits.id, habitId), eq(habits.userId, userId)))
    .returning({ id: habits.id });

  if (deleted.length === 0) {
    throw new NotFoundError('Habit not found');
  }
}
