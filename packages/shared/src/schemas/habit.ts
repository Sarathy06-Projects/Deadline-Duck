import { z } from 'zod';

export const HABIT_FREQUENCIES = ['daily', 'weekly'] as const;
export type HabitFrequency = (typeof HABIT_FREQUENCIES)[number];

export const createHabitSchema = z.object({
  title: z.string().trim().min(1, 'Habit title is required').max(120),
  category: z.string().trim().max(48).default('Wellness'),
  frequency: z.enum(HABIT_FREQUENCIES).default('daily'),
  targetPerPeriod: z.coerce.number().int().min(1).max(7).default(1),
  reminderTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, 'Use HH:MM 24-hour format')
    .optional()
    .nullable(),
  goalId: z.string().uuid().optional().nullable(),
});

export const updateHabitSchema = z
  .object({
    title: z.string().trim().min(1).max(120).optional(),
    category: z.string().trim().max(48).optional(),
    frequency: z.enum(HABIT_FREQUENCIES).optional(),
    targetPerPeriod: z.coerce.number().int().min(1).max(7).optional(),
    reminderTime: z
      .string()
      .regex(/^([01]\d|2[0-3]):([0-5]\d)$/)
      .nullable()
      .optional(),
    goalId: z.string().uuid().nullable().optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

export const toggleHabitSchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD')
    .optional(),
});

export interface HabitItem {
  id: string;
  userId: string;
  goalId: string | null;
  title: string;
  category: string;
  frequency: HabitFrequency;
  targetPerPeriod: number;
  reminderTime: string | null;
  currentStreak: number;
  longestStreak: number;
  isActive: boolean;
  completedToday: boolean;
  recentDates: string[];
  consistencyPct: number;
  createdAt: string;
  updatedAt: string;
}

export type CreateHabitInput = z.infer<typeof createHabitSchema>;
export type UpdateHabitInput = z.infer<typeof updateHabitSchema>;
