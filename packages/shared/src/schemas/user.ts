import { z } from 'zod';
import { USER_ROLES } from '../constants';
import { emailSchema, nameSchema } from './auth';

export const userRoleSchema = z.enum(USER_ROLES);

export const updateProfileSchema = z
  .object({
    name: nameSchema.optional(),
    email: emailSchema.optional(),
  })
  .refine((data) => data.name !== undefined || data.email !== undefined, {
    message: 'Provide at least one field to update',
  });

export const userPublicSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  email: z.string().email(),
  role: userRoleSchema,
  isActive: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type UserPublic = z.infer<typeof userPublicSchema>;
