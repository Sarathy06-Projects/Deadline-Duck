import type { DailyQuestItem, UserProgress } from '../schemas/gamification';
import type { GoalItem } from '../schemas/goal';
import type { HabitItem } from '../schemas/habit';
import type { TaskItem } from '../schemas/task';

export interface OverviewPayload {
  todayDate: string;
  progress: UserProgress;
  productivityScore: number;
  dailyQuests: DailyQuestItem[];
  todayTasks: TaskItem[];
  upcomingDeadlines: TaskItem[];
  atRiskTasks: TaskItem[];
  habitsToday: HabitItem[];
  goalsSummary: GoalItem[];
  focusMinutesToday: number;
  completedFocusSessionsToday: number;
  completedTasksToday: number;
  totalTasksToday: number;
}

export interface DailyTrendPoint {
  date: string;
  label: string;
  tasksCompleted: number;
  focusMinutes: number;
  habitsCompleted: number;
}

export interface InsightsPayload {
  progress: UserProgress;
  productivityScore: number;
  tasksCompletedTotal: number;
  tasksPending: number;
  tasksOverdue: number;
  taskCompletionRate: number;
  totalFocusMinutes: number;
  weeklyFocusMinutes: number;
  completedFocusSessions: number;
  totalDistractions: number;
  habitConsistencyRate: number;
  goalCompletionRate: number;
  procrastinatedTasks: TaskItem[];
  weeklyTrend: DailyTrendPoint[];
}
