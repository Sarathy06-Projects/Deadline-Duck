import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { GOAL_STATUSES } from '@app/shared';
import { users } from './users';

export const goalStatusEnum = pgEnum('goal_status', GOAL_STATUSES);

export const goals = pgTable(
  'goals',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 140 }).notNull(),
    description: text('description'),
    category: varchar('category', { length: 48 }).notNull().default('Personal'),
    targetDate: timestamp('target_date', { withTimezone: true, mode: 'date' }),
    status: goalStatusEnum('status').notNull().default('active'),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index('goals_user_status_idx').on(table.userId, table.status),
    index('goals_created_at_idx').on(table.createdAt),
  ],
);

export const goalMilestones = pgTable(
  'goal_milestones',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    goalId: uuid('goal_id')
      .notNull()
      .references(() => goals.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 140 }).notNull(),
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
  (table) => [index('goal_milestones_goal_id_idx').on(table.goalId)],
);

export type GoalRecord = typeof goals.$inferSelect;
export type GoalMilestoneRecord = typeof goalMilestones.$inferSelect;
