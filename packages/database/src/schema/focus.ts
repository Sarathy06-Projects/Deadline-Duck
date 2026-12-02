import { index, integer, pgEnum, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { FOCUS_MODES, FOCUS_STATUSES } from '@app/shared';
import { tasks } from './tasks';
import { users } from './users';

export const focusModeEnum = pgEnum('focus_mode', FOCUS_MODES);
export const focusStatusEnum = pgEnum('focus_status', FOCUS_STATUSES);

export const focusSessions = pgTable(
  'focus_sessions',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    taskId: uuid('task_id').references(() => tasks.id, { onDelete: 'set null' }),
    mode: focusModeEnum('mode').notNull().default('focus'),
    plannedMinutes: integer('planned_minutes').notNull().default(25),
    actualMinutes: integer('actual_minutes').notNull().default(0),
    distractionsCount: integer('distractions_count').notNull().default(0),
    xpEarned: integer('xp_earned').notNull().default(0),
    status: focusStatusEnum('status').notNull().default('active'),
    startedAt: timestamp('started_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    completedAt: timestamp('completed_at', { withTimezone: true, mode: 'date' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index('focus_sessions_user_started_idx').on(table.userId, table.startedAt),
    index('focus_sessions_task_idx').on(table.taskId),
  ],
);

export type FocusSessionRecord = typeof focusSessions.$inferSelect;
