import { eq } from 'drizzle-orm';
import { getDb, userStats, type DatabaseTransaction } from '@app/database';
import {
  calculateLevelProgress,
  type DailyQuestItem,
  type UserProgress,
} from '@app/shared';

export function getIsoDateString(date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function getYesterdayIsoDateString(date = new Date()): string {
  const prev = new Date(date);
  prev.setUTCDate(prev.getUTCDate() - 1);
  return prev.toISOString().slice(0, 10);
}

export function buildUserProgress(stats: {
  xp: number;
  currentStreak: number;
  longestStreak: number;
}): UserProgress {
  const levelInfo = calculateLevelProgress(stats.xp);
  return {
    ...levelInfo,
    currentStreak: stats.currentStreak,
    longestStreak: stats.longestStreak,
  };
}

export async function getUserProgress(userId: string): Promise<UserProgress> {
  const db = getDb();
  const [row] = await db
    .select()
    .from(userStats)
    .where(eq(userStats.userId, userId))
    .limit(1);

  return buildUserProgress({
    xp: row?.xp ?? 0,
    currentStreak: row?.currentStreak ?? 0,
    longestStreak: row?.longestStreak ?? 0,
  });
}

export async function awardUserXp(
  tx: DatabaseTransaction,
  userId: string,
  xpDelta: number,
): Promise<UserProgress> {
  const today = getIsoDateString();
  const yesterday = getYesterdayIsoDateString();

  const [existing] = await tx
    .select()
    .from(userStats)
    .where(eq(userStats.userId, userId))
    .limit(1);

  const currentXp = existing?.xp ?? 0;
  const nextXp = Math.max(0, currentXp + xpDelta);

  let nextStreak = existing?.currentStreak ?? 0;
  let nextLongest = existing?.longestStreak ?? 0;
  const lastActive = existing?.lastActiveDate ?? null;

  if (xpDelta > 0) {
    if (lastActive === today) {
      nextStreak = Math.max(1, nextStreak);
    } else if (lastActive === yesterday) {
      nextStreak += 1;
    } else {
      nextStreak = 1;
    }
    nextLongest = Math.max(nextLongest, nextStreak);
  }

  const nextLastActive = xpDelta > 0 ? today : lastActive;

  if (!existing) {
    const [inserted] = await tx
      .insert(userStats)
      .values({
        userId,
        xp: nextXp,
        currentStreak: nextStreak,
        longestStreak: nextLongest,
        lastActiveDate: nextLastActive,
      })
      .returning();

    return buildUserProgress({
      xp: inserted?.xp ?? nextXp,
      currentStreak: inserted?.currentStreak ?? nextStreak,
      longestStreak: inserted?.longestStreak ?? nextLongest,
    });
  }

  const [updated] = await tx
    .update(userStats)
    .set({
      xp: nextXp,
      currentStreak: nextStreak,
      longestStreak: nextLongest,
      lastActiveDate: nextLastActive,
      updatedAt: new Date(),
    })
    .where(eq(userStats.userId, userId))
    .returning();

  return buildUserProgress({
    xp: updated?.xp ?? nextXp,
    currentStreak: updated?.currentStreak ?? nextStreak,
    longestStreak: updated?.longestStreak ?? nextLongest,
  });
}

export function buildDailyQuests(counts: {
  tasksCompletedToday: number;
  habitsCompletedToday: number;
  focusSessionsToday: number;
}): DailyQuestItem[] {
  return [
    {
      id: 'quest-tasks',
      title: 'Clear 3 priority tasks',
      category: 'tasks',
      progress: Math.min(3, counts.tasksCompletedToday),
      target: 3,
      xpReward: 45,
      completed: counts.tasksCompletedToday >= 3,
    },
    {
      id: 'quest-habits',
      title: 'Check in 2 daily habits',
      category: 'habits',
      progress: Math.min(2, counts.habitsCompletedToday),
      target: 2,
      xpReward: 35,
      completed: counts.habitsCompletedToday >= 2,
    },
    {
      id: 'quest-focus',
      title: 'Complete 1 Deep Focus sprint',
      category: 'focus',
      progress: Math.min(1, counts.focusSessionsToday),
      target: 1,
      xpReward: 40,
      completed: counts.focusSessionsToday >= 1,
    },
  ];
}
