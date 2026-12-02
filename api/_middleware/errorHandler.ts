import type { Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import { API_ERROR_CODES, type ApiErrorCode } from '@app/shared';
import { getServerEnv } from '../_utils/env.js';
import { fail } from '../_utils/response.js';

export class AppError extends Error {
  public readonly status: ContentfulStatusCode;
  public readonly code: ApiErrorCode;
  public readonly details?: Record<string, string[]>;

  constructor(
    message: string,
    status: ContentfulStatusCode,
    code: ApiErrorCode,
    details?: Record<string, string[]>,
  ) {
    super(message);
    this.name = this.constructor.name;
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export class BadRequestError extends AppError {
  constructor(message = 'Invalid request') {
    super(message, 400, API_ERROR_CODES.BAD_REQUEST);
  }
}

export class ValidationError extends AppError {
  constructor(details: Record<string, string[]>, message = 'Validation failed') {
    super(message, 400, API_ERROR_CODES.VALIDATION_ERROR, details);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'Authentication required') {
    super(message, 401, API_ERROR_CODES.UNAUTHORIZED);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'You do not have permission to perform this action') {
    super(message, 403, API_ERROR_CODES.FORBIDDEN);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'Resource not found') {
    super(message, 404, API_ERROR_CODES.NOT_FOUND);
  }
}

export class ConflictError extends AppError {
  constructor(message = 'Resource already exists') {
    super(message, 409, API_ERROR_CODES.CONFLICT);
  }
}

export class RateLimitedError extends AppError {
  constructor(message = 'Too many requests. Please try again later.') {
    super(message, 429, API_ERROR_CODES.RATE_LIMITED);
  }
}

export function handleError(err: unknown, c: Context) {
  if (err instanceof AppError) {
    return fail(c, err.status, err.code, err.message, err.details);
  }

  const requestId = c.get('requestId') as string | undefined;
  const env = getServerEnv();

  // Log full error server-side only; never expose stack traces or SQL internals to clients
  console.error(
    JSON.stringify({
      level: 'error',
      requestId,
      message: err instanceof Error ? err.message : 'Unknown unhandled error',
      stack: env.APP_ENV === 'production' ? undefined : err instanceof Error ? err.stack : undefined,
    }),
  );

  return fail(
    c,
    500,
    API_ERROR_CODES.INTERNAL_ERROR,
    'An unexpected error occurred. Please try again later.',
  );
}

export function handleNotFound(c: Context) {
  return fail(c, 404, API_ERROR_CODES.NOT_FOUND, `Route ${c.req.method} ${c.req.path} not found`);
}
