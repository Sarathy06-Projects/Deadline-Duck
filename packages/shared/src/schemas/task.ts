import { z } from 'zod';
import { paginationQuerySchema } from './pagination';

export const TASK_PRIORITIES = ['low', 'medium', 'high', 'urgent'] as const;
export type TaskPriority = (typeof TASK_PRIORITIES)[number];

export const TASK_STATUSES = ['pending', 'completed'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

export const ENERGY_LEVELS = ['low', 'medium', 'high'] as const;
export type EnergyLevel = (typeof ENERGY_LEVELS)[number];

export const TASK_RECURRENCES = ['none', 'daily', 'weekly', 'monthly'] as const;
export type TaskRecurrence = (typeof TASK_RECURRENCES)[number];

export const TASK_XP_BY_PRIORITY: Record<TaskPriority, number> = {
  low: 15,
  medium: 25,
  high: 40,
  urgent: 60,
};

export const subtaskInputSchema = z.object({
  title: z.string().trim().min(1, 'Subtask title is required').max(160),
});

export const createTaskSchema = z.object({
  title: z.string().trim().min(1, 'Task title is required').max(160),
  description: z.string().trim().max(2000).optional(),
  priority: z.enum(TASK_PRIORITIES).default('medium'),
  energyLevel: z.enum(ENERGY_LEVELS).default('medium'),
  category: z.string().trim().max(48).default('General'),
  tags: z.array(z.string().trim().min(1).max(32)).max(8).default([]),
  dueDate: z.string().datetime({ offset: true }).optional().nullable(),
  scheduledStart: z.string().datetime({ offset: true }).optional().nullable(),
  scheduledEnd: z.string().datetime({ offset: true }).optional().nullable(),
  estimatedMinutes: z.coerce.number().int().min(5).max(480).default(25),
  recurrence: z.enum(TASK_RECURRENCES).default('none'),
  isMyDay: z.boolean().default(true),
  goalId: z.string().uuid().optional().nullable(),
  subtasks: z.array(subtaskInputSchema).max(20).optional(),
});

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(1).max(160).optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    priority: z.enum(TASK_PRIORITIES).optional(),
    energyLevel: z.enum(ENERGY_LEVELS).optional(),
    category: z.string().trim().max(48).optional(),
    tags: z.array(z.string().trim().min(1).max(32)).max(8).optional(),
    dueDate: z.string().datetime({ offset: true }).nullable().optional(),
    scheduledStart: z.string().datetime({ offset: true }).nullable().optional(),
    scheduledEnd: z.string().datetime({ offset: true }).nullable().optional(),
    estimatedMinutes: z.coerce.number().int().min(5).max(480).optional(),
    recurrence: z.enum(TASK_RECURRENCES).optional(),
    isMyDay: z.boolean().optional(),
    goalId: z.string().uuid().nullable().optional(),
    postponeByDays: z.coerce.number().int().min(1).max(30).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

export const taskQuerySchema = paginationQuerySchema.extend({
  status: z.enum(['all', ...TASK_STATUSES]).default('all'),
  priority: z.enum(['all', ...TASK_PRIORITIES]).default('all'),
  category: z.string().trim().max(48).optional(),
  myDayOnly: z.coerce.boolean().optional(),
  goalId: z.string().uuid().optional(),
});

export interface SubtaskItem {
  id: string;
  taskId: string;
  title: string;
  isCompleted: boolean;
  sortOrder: number;
}

export interface TaskItem {
  id: string;
  userId: string;
  goalId: string | null;
  title: string;
  description: string | null;
  status: TaskStatus;
  priority: TaskPriority;
  energyLevel: EnergyLevel;
  category: string;
  tags: string[];
  dueDate: string | null;
  scheduledStart: string | null;
  scheduledEnd: string | null;
  estimatedMinutes: number;
  recurrence: TaskRecurrence;
  isMyDay: boolean;
  postponeCount: number;
  xpAwarded: number;
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  subtasks: SubtaskItem[];
}

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;
export type TaskQuery = z.infer<typeof taskQuerySchema>;
