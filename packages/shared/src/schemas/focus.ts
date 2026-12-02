import { z } from 'zod';

export const FOCUS_MODES = ['focus', 'short_break', 'long_break'] as const;
export type FocusMode = (typeof FOCUS_MODES)[number];

export const FOCUS_STATUSES = ['active', 'completed', 'abandoned'] as const;
export type FocusStatus = (typeof FOCUS_STATUSES)[number];

export const startFocusSessionSchema = z.object({
  taskId: z.string().uuid().optional().nullable(),
  mode: z.enum(FOCUS_MODES).default('focus'),
  plannedMinutes: z.coerce.number().int().min(1).max(180).default(25),
});

export const completeFocusSessionSchema = z.object({
  actualMinutes: z.coerce.number().int().min(0).max(180),
  distractionsCount: z.coerce.number().int().min(0).max(999).default(0),
  status: z.enum(['completed', 'abandoned']).default('completed'),
});

export interface FocusSessionItem {
  id: string;
  userId: string;
  taskId: string | null;
  taskTitle: string | null;
  mode: FocusMode;
  plannedMinutes: number;
  actualMinutes: number;
  distractionsCount: number;
  xpEarned: number;
  status: FocusStatus;
  startedAt: string;
  completedAt: string | null;
}

export type StartFocusSessionInput = z.infer<typeof startFocusSessionSchema>;
export type CompleteFocusSessionInput = z.infer<typeof completeFocusSessionSchema>;
