import { z } from 'zod';
import { PASSWORD_CONSTRAINTS } from '../constants';

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email('Please enter a valid email address')
  .max(255, 'Email must be at most 255 characters');

export const nameSchema = z
  .string()
  .trim()
  .min(2, 'Name must be at least 2 characters')
  .max(80, 'Name must be at most 80 characters');

export const passwordSchema = z
  .string()
  .min(
    PASSWORD_CONSTRAINTS.minLength,
    `Password must be at least ${PASSWORD_CONSTRAINTS.minLength} characters`,
  )
  .max(
    PASSWORD_CONSTRAINTS.maxLength,
    `Password must be at most ${PASSWORD_CONSTRAINTS.maxLength} characters`,
  )
  .regex(/[A-Za-z]/, 'Password must contain at least one letter')
  .regex(/[0-9]/, 'Password must contain at least one number');

export const registerSchema = z.object({
  name: nameSchema,
  email: emailSchema,
  password: passwordSchema,
});

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(1, 'Password is required')
    .max(PASSWORD_CONSTRAINTS.maxLength, 'Password is too long'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
