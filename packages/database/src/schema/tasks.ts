import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import {
  ENERGY_LEVELS,
  TASK_PRIORITIES,
  TASK_RECURRENCES,
  TASK_STATUSES,
} from '@app/shared';
import { goals } from './goals';
import { users } from './users';

export const taskPriorityEnum = pgEnum('task_priority', TASK_PRIORITIES);
export const taskStatusEnum = pgEnum('task_status', TASK_STATUSES);
export const energyLevelEnum = pgEnum('energy_level', ENERGY_LEVELS);
export const taskRecurrenceEnum = pgEnum('task_recurrence', TASK_RECURRENCES);

export const tasks = pgTable(
  'tasks',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    goalId: uuid('goal_id').references(() => goals.id, { onDelete: 'set null' }),
    title: varchar('title', { length: 160 }).notNull(),
    description: text('description'),
    status: taskStatusEnum('status').notNull().default('pending'),
    priority: taskPriorityEnum('priority').notNull().default('medium'),
    energyLevel: energyLevelEnum('energy_level').notNull().default('medium'),
    category: varchar('category', { length: 48 }).notNull().default('General'),
    tags: jsonb('tags').$type<string[]>().notNull().default([]),
    dueDate: timestamp('due_date', { withTimezone: true, mode: 'date' }),
    scheduledStart: timestamp('scheduled_start', { withTimezone: true, mode: 'date' }),
    scheduledEnd: timestamp('scheduled_end', { withTimezone: true, mode: 'date' }),
    estimatedMinutes: integer('estimated_minutes').notNull().default(25),
    recurrence: taskRecurrenceEnum('recurrence').notNull().default('none'),
    isMyDay: boolean('is_my_day').notNull().default(true),
    postponeCount: integer('postpone_count').notNull().default(0),
    xpAwarded: integer('xp_awarded').notNull().default(0),
    completedAt: timestamp('completed_at', { withTimezone: true, mode: 'date' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index('tasks_user_status_idx').on(table.userId, table.status),
    index('tasks_user_due_idx').on(table.userId, table.dueDate),
    index('tasks_goal_id_idx').on(table.goalId),
  ],
);

export const taskSubtasks = pgTable(
  'task_subtasks',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    taskId: uuid('task_id')
      .notNull()
      .references(() => tasks.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 160 }).notNull(),
    isCompleted: boolean('is_completed').notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [index('task_subtasks_task_id_idx').on(table.taskId)],
);

export type TaskRecord = typeof tasks.$inferSelect;
export type TaskSubtaskRecord = typeof taskSubtasks.$inferSelect;
