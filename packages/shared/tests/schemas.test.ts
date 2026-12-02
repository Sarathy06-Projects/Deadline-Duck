import { describe, expect, it } from 'vitest';
import {
  loginSchema,
  paginationQuerySchema,
  registerSchema,
  updateProfileSchema,
  userPublicSchema,
} from '../src/index.js';

describe('shared Zod schemas', () => {
  it('validates and normalizes registration input', () => {
    const parsed = registerSchema.parse({
      name: '  Alex Rivera  ',
      email: '  ALEX@Example.COM ',
      password: 'Password123',
    });

    expect(parsed).toEqual({
      name: 'Alex Rivera',
      email: 'alex@example.com',
      password: 'Password123',
    });
  });

  it('rejects weak passwords and invalid emails on registration', () => {
    const result = registerSchema.safeParse({
      name: 'A',
      email: 'not-an-email',
      password: 'short',
    });

    expect(result.success).toBe(false);
    if (!result.success) {
      const fields = result.error.issues.map((i) => i.path[0]);
      expect(fields).toContain('name');
      expect(fields).toContain('email');
      expect(fields).toContain('password');
    }
  });

  it('requires password complexity (letter + digit)', () => {
    const lettersOnly = registerSchema.safeParse({
      name: 'Alex Rivera',
      email: 'alex@example.com',
      password: 'onlyletters',
    });
    const digitsOnly = registerSchema.safeParse({
      name: 'Alex Rivera',
      email: 'alex@example.com',
      password: '123456789',
    });

    expect(lettersOnly.success).toBe(false);
    expect(digitsOnly.success).toBe(false);
  });

  it('validates login input', () => {
    const valid = loginSchema.safeParse({
      email: 'User@Example.com',
      password: 'x',
    });
    expect(valid.success).toBe(true);

    const emptyPass = loginSchema.safeParse({
      email: 'user@example.com',
      password: '',
    });
    expect(emptyPass.success).toBe(false);
  });

  it('requires at least one field on profile updates', () => {
    const empty = updateProfileSchema.safeParse({});
    expect(empty.success).toBe(false);

    const partial = updateProfileSchema.safeParse({ name: '  New Name ' });
    expect(partial.success).toBe(true);
    if (partial.success) {
      expect(partial.data.name).toBe('New Name');
    }
  });

  it('coerces and clamps pagination query params', () => {
    const defaults = paginationQuerySchema.parse({});
    expect(defaults).toEqual({ page: 1, limit: 10 });

    const coerced = paginationQuerySchema.parse({ page: '3', limit: '25', search: '  duck ' });
    expect(coerced).toEqual({ page: 3, limit: 25, search: 'duck' });

    const invalidLimit = paginationQuerySchema.safeParse({ limit: '100' });
    expect(invalidLimit.success).toBe(false);
  });

  it('validates userPublicSchema shape', () => {
    const parsed = userPublicSchema.safeParse({
      id: '550e8400-e29b-41d4-a716-446655440000',
      name: 'Alex Rivera',
      email: 'alex@example.com',
      role: 'user',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    expect(parsed.success).toBe(true);
  });
});
