import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { HABIT_FREQUENCIES } from '@app/shared';
import { goals } from './goals';
import { users } from './users';

export const habitFrequencyEnum = pgEnum('habit_frequency', HABIT_FREQUENCIES);

export const habits = pgTable(
  'habits',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    goalId: uuid('goal_id').references(() => goals.id, { onDelete: 'set null' }),
    title: varchar('title', { length: 120 }).notNull(),
    category: varchar('category', { length: 48 }).notNull().default('Wellness'),
    frequency: habitFrequencyEnum('frequency').notNull().default('daily'),
    targetPerPeriod: integer('target_per_period').notNull().default(1),
    reminderTime: varchar('reminder_time', { length: 5 }),
    currentStreak: integer('current_streak').notNull().default(0),
    longestStreak: integer('longest_streak').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [index('habits_user_active_idx').on(table.userId, table.isActive)],
);

export const habitLogs = pgTable(
  'habit_logs',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    habitId: uuid('habit_id')
      .notNull()
      .references(() => habits.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    completedDate: varchar('completed_date', { length: 10 }).notNull(),
    count: integer('count').notNull().default(1),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex('habit_logs_habit_date_unique_idx').on(table.habitId, table.completedDate),
    index('habit_logs_user_date_idx').on(table.userId, table.completedDate),
  ],
);

export type HabitRecord = typeof habits.$inferSelect;
export type HabitLogRecord = typeof habitLogs.$inferSelect;
