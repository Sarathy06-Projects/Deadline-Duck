import { relations } from 'drizzle-orm';
import { focusSessions } from './focus';
import { userStats } from './gamification';
import { goalMilestones, goals } from './goals';
import { habitLogs, habits } from './habits';
import { notes } from './notes';
import { sessions } from './sessions';
import { tasks, taskSubtasks } from './tasks';
import { users } from './users';

export const usersRelations = relations(users, ({ many, one }) => ({
  sessions: many(sessions),
  stats: one(userStats, {
    fields: [users.id],
    references: [userStats.userId],
  }),
  tasks: many(tasks),
  habits: many(habits),
  goals: many(goals),
  focusSessions: many(focusSessions),
  notes: many(notes),
}));

export const sessionsRelations = relations(sessions, ({ one }) => ({
  user: one(users, {
    fields: [sessions.userId],
    references: [users.id],
  }),
}));

export const goalsRelations = relations(goals, ({ one, many }) => ({
  user: one(users, { fields: [goals.userId], references: [users.id] }),
  milestones: many(goalMilestones),
  tasks: many(tasks),
  habits: many(habits),
}));

export const goalMilestonesRelations = relations(goalMilestones, ({ one }) => ({
  goal: one(goals, { fields: [goalMilestones.goalId], references: [goals.id] }),
}));

export const tasksRelations = relations(tasks, ({ one, many }) => ({
  user: one(users, { fields: [tasks.userId], references: [users.id] }),
  goal: one(goals, { fields: [tasks.goalId], references: [goals.id] }),
  subtasks: many(taskSubtasks),
  focusSessions: many(focusSessions),
}));

export const taskSubtasksRelations = relations(taskSubtasks, ({ one }) => ({
  task: one(tasks, { fields: [taskSubtasks.taskId], references: [tasks.id] }),
}));

export const habitsRelations = relations(habits, ({ one, many }) => ({
  user: one(users, { fields: [habits.userId], references: [users.id] }),
  goal: one(goals, { fields: [habits.goalId], references: [goals.id] }),
  logs: many(habitLogs),
}));

export const habitLogsRelations = relations(habitLogs, ({ one }) => ({
  habit: one(habits, { fields: [habitLogs.habitId], references: [habits.id] }),
}));

export const focusSessionsRelations = relations(focusSessions, ({ one }) => ({
  user: one(users, { fields: [focusSessions.userId], references: [users.id] }),
  task: one(tasks, { fields: [focusSessions.taskId], references: [tasks.id] }),
}));

export const notesRelations = relations(notes, ({ one }) => ({
  user: one(users, { fields: [notes.userId], references: [users.id] }),
  linkedTask: one(tasks, { fields: [notes.linkedTaskId], references: [tasks.id] }),
}));

export { users, userRoleEnum } from './users';
export type { UserRecord, NewUserRecord } from './users';
export { sessions } from './sessions';
export type { SessionRecord, NewSessionRecord } from './sessions';
export { userStats } from './gamification';
export type { UserStatsRecord } from './gamification';
export { goals, goalMilestones, goalStatusEnum } from './goals';
export type { GoalRecord, GoalMilestoneRecord } from './goals';
export {
  tasks,
  taskSubtasks,
  taskPriorityEnum,
  taskStatusEnum,
  energyLevelEnum,
  taskRecurrenceEnum,
} from './tasks';
export type { TaskRecord, TaskSubtaskRecord } from './tasks';
export { habits, habitLogs, habitFrequencyEnum } from './habits';
export type { HabitRecord, HabitLogRecord } from './habits';
export { focusSessions, focusModeEnum, focusStatusEnum } from './focus';
export type { FocusSessionRecord } from './focus';
export { notes } from './notes';
export type { NoteRecord } from './notes';
