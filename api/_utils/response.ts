import type { Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';
import type {
  ApiErrorCode,
  ApiErrorResponse,
  ApiMeta,
  ApiSuccessResponse,
} from '@app/shared';

export function ok<T>(
  c: Context,
  data: T,
  status: ContentfulStatusCode = 200,
  meta?: Omit<ApiMeta, 'requestId'>,
) {
  const requestId = c.get('requestId') as string | undefined;
  const payload: ApiSuccessResponse<T> = {
    success: true,
    data,
    meta: {
      ...(requestId ? { requestId } : {}),
      ...meta,
    },
  };
  return c.json(payload, status);
}

export function created<T>(c: Context, data: T) {
  return ok(c, data, 201);
}

export function fail(
  c: Context,
  status: ContentfulStatusCode,
  code: ApiErrorCode,
  message: string,
  details?: Record<string, string[]>,
) {
  const requestId = c.get('requestId') as string | undefined;
  const payload: ApiErrorResponse = {
    success: false,
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
    ...(requestId ? { meta: { requestId } } : {}),
  };
  return c.json(payload, status);
}
