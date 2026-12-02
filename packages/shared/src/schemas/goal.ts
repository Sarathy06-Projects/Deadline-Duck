import { z } from 'zod';

export const GOAL_STATUSES = ['active', 'completed', 'archived'] as const;
export type GoalStatus = (typeof GOAL_STATUSES)[number];

export const createGoalSchema = z.object({
  title: z.string().trim().min(1, 'Goal title is required').max(140),
  description: z.string().trim().max(1000).optional(),
  category: z.string().trim().max(48).default('Personal'),
  targetDate: z.string().datetime({ offset: true }).optional().nullable(),
  milestones: z.array(z.string().trim().min(1).max(140)).max(15).optional(),
});

export const updateGoalSchema = z
  .object({
    title: z.string().trim().min(1).max(140).optional(),
    description: z.string().trim().max(1000).nullable().optional(),
    category: z.string().trim().max(48).optional(),
    targetDate: z.string().datetime({ offset: true }).nullable().optional(),
    status: z.enum(GOAL_STATUSES).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

export const createMilestoneSchema = z.object({
  title: z.string().trim().min(1, 'Milestone title is required').max(140),
});

export interface GoalMilestoneItem {
  id: string;
  goalId: string;
  title: string;
  isCompleted: boolean;
  sortOrder: number;
}

export interface GoalItem {
  id: string;
  userId: string;
  title: string;
  description: string | null;
  category: string;
  targetDate: string | null;
  status: GoalStatus;
  progressPct: number;
  linkedTaskCount: number;
  completedTaskCount: number;
  milestones: GoalMilestoneItem[];
  createdAt: string;
  updatedAt: string;
}

export type CreateGoalInput = z.infer<typeof createGoalSchema>;
export type UpdateGoalInput = z.infer<typeof updateGoalSchema>;
