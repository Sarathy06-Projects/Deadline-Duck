import { Platform } from 'react-native';
import type { ApiErrorCode, ApiMeta, ApiResponse } from '@app/shared';
import { getApiBaseUrl } from '@/utils/env';
import { tokenStorage } from './tokenStorage';

export class ApiClientError extends Error {
  public readonly status: number;
  public readonly code: ApiErrorCode | 'NETWORK_ERROR' | 'TIMEOUT_ERROR';
  public readonly details?: Record<string, string[]>;

  constructor(
    message: string,
    status: number,
    code: ApiErrorCode | 'NETWORK_ERROR' | 'TIMEOUT_ERROR',
    details?: Record<string, string[]>,
  ) {
    super(message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export interface RequestOptions extends Omit<RequestInit, 'body' | 'headers'> {
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined>;
  headers?: Record<string, string>;
  timeoutMs?: number;
}

export interface ApiResult<T> {
  data: T;
  meta?: ApiMeta;
}

function buildUrl(path: string, query?: RequestOptions['query']): string {
  const base = getApiBaseUrl();
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  let url = `${base}${normalizedPath}`;

  if (query) {
    const params = new URLSearchParams();
    for (const [key, val] of Object.entries(query)) {
      if (val !== undefined && val !== '') {
        params.set(key, String(val));
      }
    }
    const qs = params.toString();
    if (qs.length > 0) {
      url += `${url.includes('?') ? '&' : '?'}${qs}`;
    }
  }

  return url;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<ApiResult<T>> {
  const { body, query, headers = {}, timeoutMs = 15_000, method = 'GET', ...rest } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const requestHeaders: Record<string, string> = {
      Accept: 'application/json',
      'X-Client-Platform': Platform.OS,
      'X-Requested-With': 'XMLHttpRequest',
      ...headers,
    };

    if (body !== undefined) {
      requestHeaders['Content-Type'] = 'application/json';
    }

    if (Platform.OS !== 'web') {
      const token = await tokenStorage.getToken();
      if (token) {
        requestHeaders.Authorization = `Bearer ${token}`;
      }
    }

    const response = await fetch(buildUrl(path, query), {
      method,
      headers: requestHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: Platform.OS === 'web' ? 'include' : 'omit',
      signal: controller.signal,
      ...rest,
    });

    const contentType = response.headers.get('content-type') ?? '';
    const isJson = contentType.includes('application/json');
    const json = isJson ? ((await response.json()) as ApiResponse<T>) : null;

    if (!response.ok || !json || !json.success) {
      if (json && !json.success) {
        throw new ApiClientError(
          json.error.message,
          response.status,
          json.error.code,
          json.error.details,
        );
      }
      throw new ApiClientError(
        `Request failed with status ${response.status}`,
        response.status,
        'INTERNAL_ERROR',
      );
    }

    return {
      data: json.data,
      meta: json.meta,
    };
  } catch (err) {
    if (err instanceof ApiClientError) {
      throw err;
    }
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ApiClientError('Request timed out. Please try again.', 408, 'TIMEOUT_ERROR');
    }
    throw new ApiClientError(
      'Unable to connect to the server. Check your network connection.',
      0,
      'NETWORK_ERROR',
    );
  } finally {
    clearTimeout(timer);
  }
}
