import type { ValidationTargets } from 'hono';
import { zValidator } from '@hono/zod-validator';
import type { ZodType } from 'zod';
import { ValidationError } from '../_middleware/errorHandler.js';

function formatZodIssues(issues: ReadonlyArray<{ path: PropertyKey[]; message: string }>) {
  const details: Record<string, string[]> = {};
  for (const issue of issues) {
    const key = issue.path.length > 0 ? issue.path.map(String).join('.') : '_root';
    if (!details[key]) {
      details[key] = [];
    }
    details[key].push(issue.message);
  }
  return details;
}

export function validate<T extends keyof ValidationTargets, Schema extends ZodType>(
  target: T,
  schema: Schema,
) {
  return zValidator(target, schema, (result) => {
    if (!result.success) {
      const details = formatZodIssues(result.error.issues);
      throw new ValidationError(details, 'Request validation failed');
    }
  });
}

export function validateJson<Schema extends ZodType>(schema: Schema) {
  return validate('json', schema);
}

export function validateQuery<Schema extends ZodType>(schema: Schema) {
  return validate('query', schema);
}
