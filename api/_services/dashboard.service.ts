import { asc, desc, eq, gte, inArray } from 'drizzle-orm';
import { focusSessions, getDb, habitLogs, tasks, taskSubtasks } from '@app/database';
import type {
  DailyTrendPoint,
  InsightsPayload,
  OverviewPayload,
  SubtaskItem,
  TaskItem,
} from '@app/shared';
import {
  buildDailyQuests,
  getIsoDateString,
  getUserProgress,
} from './gamification.service.js';
import { listGoals } from './goals.service.js';
import { listHabits } from './habits.service.js';
import { mapTask } from './tasks.service.js';

function getRecentDays(days: number): Array<{ date: string; label: string }> {
  const out: Array<{ date: string; label: string }> = [];
  const base = new Date();
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(base);
    d.setUTCDate(base.getUTCDate() - i);
    out.push({
      date: getIsoDateString(d),
      label: d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
    });
  }
  return out;
}

async function attachSubtasks(userId: string, taskRows: Array<typeof tasks.$inferSelect>): Promise<TaskItem[]> {
  if (taskRows.length === 0) return [];
  const db = getDb();
  const ids = taskRows.map((t) => t.id);
  const subRows = await db
    .select()
    .from(taskSubtasks)
    .where(inArray(taskSubtasks.taskId, ids))
    .orderBy(asc(taskSubtasks.sortOrder));

  const map = new Map<string, SubtaskItem[]>();
  for (const s of subRows) {
    if (s.userId !== userId) continue;
    const arr = map.get(s.taskId) ?? [];
    arr.push({
      id: s.id,
      taskId: s.taskId,
      title: s.title,
      isCompleted: s.isCompleted,
      sortOrder: s.sortOrder,
    });
    map.set(s.taskId, arr);
  }
  return taskRows.map((t) => mapTask(t, map.get(t.id) ?? []));
}

function computeProductivityScore(input: {
  tasksCompletedToday: number;
  totalTasksToday: number;
  habitsCompletedToday: number;
  totalHabits: number;
  focusMinutesToday: number;
}): number {
  const taskScore =
    input.totalTasksToday > 0
      ? (input.tasksCompletedToday / input.totalTasksToday) * 45
      : input.tasksCompletedToday > 0
        ? 45
        : 15;
  const habitScore =
    input.totalHabits > 0
      ? (input.habitsCompletedToday / input.totalHabits) * 30
      : 10;
  const focusScore = Math.min(25, (input.focusMinutesToday / 50) * 25);
  return Math.min(100, Math.round(taskScore + habitScore + focusScore));
}

export async function getOverview(userId: string): Promise<OverviewPayload> {
  const db = getDb();
  const today = getIsoDateString();
  const now = new Date();
  const in48Hours = new Date(now.getTime() + 48 * 60 * 60 * 1000);

  const [progress, allUserTasks, habitsToday, goalsSummary, sessionRows] = await Promise.all([
    getUserProgress(userId),
    db
      .select()
      .from(tasks)
      .where(eq(tasks.userId, userId))
      .orderBy(asc(tasks.status), desc(tasks.createdAt))
      .limit(100),
    listHabits(userId),
    listGoals(userId),
    db
      .select()
      .from(focusSessions)
      .where(eq(focusSessions.userId, userId))
      .orderBy(desc(focusSessions.startedAt))
      .limit(30),
  ]);

  const hydratedTasks = await attachSubtasks(userId, allUserTasks);

  const todayTasks = hydratedTasks.filter((t) => {
    const dueIso = t.dueDate ? t.dueDate.slice(0, 10) : null;
    return t.isMyDay || dueIso === today;
  });

  const completedTasksToday = hydratedTasks.filter(
    (t) => t.status === 'completed' && t.completedAt?.slice(0, 10) === today,
  ).length;

  const upcomingDeadlines = hydratedTasks
    .filter((t) => t.status === 'pending' && t.dueDate !== null)
    .sort((a, b) => new Date(a.dueDate!).getTime() - new Date(b.dueDate!).getTime())
    .slice(0, 6);

  const atRiskTasks = hydratedTasks
    .filter((t) => {
      if (t.status !== 'pending') return false;
      const dueSoon = t.dueDate ? new Date(t.dueDate) <= in48Hours : false;
      return dueSoon || t.postponeCount >= 2;
    })
    .slice(0, 5);

  const habitsCompletedToday = habitsToday.filter((h) => h.completedToday).length;

  let focusMinutesToday = 0;
  let completedFocusSessionsToday = 0;
  for (const s of sessionRows) {
    if (s.status === 'completed' && s.mode === 'focus' && getIsoDateString(s.startedAt) === today) {
      focusMinutesToday += s.actualMinutes;
      completedFocusSessionsToday += 1;
    }
  }

  const dailyQuests = buildDailyQuests({
    tasksCompletedToday: completedTasksToday,
    habitsCompletedToday,
    focusSessionsToday: completedFocusSessionsToday,
  });

  const productivityScore = computeProductivityScore({
    tasksCompletedToday: completedTasksToday,
    totalTasksToday: todayTasks.length,
    habitsCompletedToday,
    totalHabits: habitsToday.length,
    focusMinutesToday,
  });

  return {
    todayDate: today,
    progress,
    productivityScore,
    dailyQuests,
    todayTasks: todayTasks.slice(0, 12),
    upcomingDeadlines,
    atRiskTasks,
    habitsToday,
    goalsSummary: goalsSummary.slice(0, 4),
    focusMinutesToday,
    completedFocusSessionsToday,
    completedTasksToday,
    totalTasksToday: todayTasks.length,
  };
}

export async function getInsights(userId: string): Promise<InsightsPayload> {
  const db = getDb();
  const now = new Date();
  const days = getRecentDays(7);
  const oldestDay = days[0]?.date ?? getIsoDateString();
  const oldestDateObj = new Date(`${oldestDay}T00:00:00Z`);

  const [progress, allTasks, allHabits, allGoals, focusRows, recentHabitLogs] = await Promise.all([
    getUserProgress(userId),
    db.select().from(tasks).where(eq(tasks.userId, userId)).orderBy(desc(tasks.createdAt)).limit(250),
    listHabits(userId),
    listGoals(userId),
    db
      .select()
      .from(focusSessions)
      .where(eq(focusSessions.userId, userId))
      .orderBy(desc(focusSessions.startedAt))
      .limit(200),
    db
      .select()
      .from(habitLogs)
      .where(gte(habitLogs.completedDate, oldestDay)),
  ]);

  const hydratedTasks = await attachSubtasks(userId, allTasks);
  const tasksCompletedTotal = hydratedTasks.filter((t) => t.status === 'completed').length;
  const tasksPending = hydratedTasks.filter((t) => t.status === 'pending').length;
  const tasksOverdue = hydratedTasks.filter(
    (t) => t.status === 'pending' && t.dueDate && new Date(t.dueDate) < now,
  ).length;

  const taskCompletionRate =
    hydratedTasks.length > 0 ? Math.round((tasksCompletedTotal / hydratedTasks.length) * 100) : 0;

  let totalFocusMinutes = 0;
  let weeklyFocusMinutes = 0;
  let completedFocusSessions = 0;
  let totalDistractions = 0;

  for (const s of focusRows) {
    totalDistractions += s.distractionsCount;
    if (s.status === 'completed' && s.mode === 'focus') {
      totalFocusMinutes += s.actualMinutes;
      completedFocusSessions += 1;
      if (s.startedAt >= oldestDateObj) {
        weeklyFocusMinutes += s.actualMinutes;
      }
    }
  }

  const habitConsistencyRate =
    allHabits.length > 0
      ? Math.round(allHabits.reduce((sum, h) => sum + h.consistencyPct, 0) / allHabits.length)
      : 0;

  const goalCompletionRate =
    allGoals.length > 0
      ? Math.round(allGoals.reduce((sum, g) => sum + g.progressPct, 0) / allGoals.length)
      : 0;

  const procrastinatedTasks = hydratedTasks
    .filter(
      (t) =>
        t.status === 'pending' &&
        (t.postponeCount >= 2 || (t.dueDate !== null && new Date(t.dueDate) < now)),
    )
    .slice(0, 6);

  const userHabitLogs = recentHabitLogs.filter((l) => l.userId === userId);
  const weeklyTrend: DailyTrendPoint[] = days.map(({ date, label }) => {
    const tasksCompleted = hydratedTasks.filter(
      (t) => t.status === 'completed' && t.completedAt?.slice(0, 10) === date,
    ).length;
    const focusMinutes = focusRows
      .filter(
        (s) => s.status === 'completed' && s.mode === 'focus' && getIsoDateString(s.startedAt) === date,
      )
      .reduce((acc, s) => acc + s.actualMinutes, 0);
    const habitsCompleted = userHabitLogs.filter((l) => l.completedDate === date).length;
    return {
      date,
      label,
      tasksCompleted,
      focusMinutes,
      habitsCompleted,
    };
  });

  const todayPoint = weeklyTrend[weeklyTrend.length - 1];
  const productivityScore = computeProductivityScore({
    tasksCompletedToday: todayPoint?.tasksCompleted ?? 0,
    totalTasksToday: Math.max(1, tasksPending > 0 ? Math.min(5, tasksPending) : 1),
    habitsCompletedToday: todayPoint?.habitsCompleted ?? 0,
    totalHabits: allHabits.length,
    focusMinutesToday: todayPoint?.focusMinutes ?? 0,
  });

  return {
    progress,
    productivityScore,
    tasksCompletedTotal,
    tasksPending,
    tasksOverdue,
    taskCompletionRate,
    totalFocusMinutes,
    weeklyFocusMinutes,
    completedFocusSessions,
    totalDistractions,
    habitConsistencyRate,
    goalCompletionRate,
    procrastinatedTasks,
    weeklyTrend,
  };
}
