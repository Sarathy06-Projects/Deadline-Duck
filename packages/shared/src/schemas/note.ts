import { z } from 'zod';

export const createNoteSchema = z.object({
  title: z.string().trim().min(1, 'Note title is required').max(140),
  content: z.string().trim().max(10000).default(''),
  folder: z.string().trim().max(48).default('Inbox'),
  tags: z.array(z.string().trim().min(1).max(32)).max(8).default([]),
  isPinned: z.boolean().default(false),
  linkedTaskId: z.string().uuid().optional().nullable(),
});

export const updateNoteSchema = z
  .object({
    title: z.string().trim().min(1).max(140).optional(),
    content: z.string().trim().max(10000).optional(),
    folder: z.string().trim().max(48).optional(),
    tags: z.array(z.string().trim().min(1).max(32)).max(8).optional(),
    isPinned: z.boolean().optional(),
    linkedTaskId: z.string().uuid().nullable().optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'Provide at least one field to update',
  });

export interface NoteItem {
  id: string;
  userId: string;
  linkedTaskId: string | null;
  title: string;
  content: string;
  folder: string;
  tags: string[];
  isPinned: boolean;
  createdAt: string;
  updatedAt: string;
}

export type CreateNoteInput = z.infer<typeof createNoteSchema>;
export type UpdateNoteInput = z.infer<typeof updateNoteSchema>;
