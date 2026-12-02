import type { ApiErrorCode, ClientPlatform } from '../constants';
import type { UserPublic } from '../schemas/user';

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface ApiMeta {
  requestId?: string;
  pagination?: PaginationMeta;
}

export interface ApiSuccessResponse<T> {
  success: true;
  data: T;
  meta?: ApiMeta;
}

export interface ApiErrorDetails {
  code: ApiErrorCode;
  message: string;
  details?: Record<string, string[]>;
}

export interface ApiErrorResponse {
  success: false;
  error: ApiErrorDetails;
  meta?: ApiMeta;
}

export type ApiResponse<T> = ApiSuccessResponse<T> | ApiErrorResponse;

export interface SessionInfo {
  id: string;
  platform: ClientPlatform;
  userAgent: string | null;
  expiresAt: string;
  createdAt: string;
  isCurrent?: boolean;
}

export interface AuthPayload {
  user: UserPublic;
  session: SessionInfo;
  /** Returned only for native mobile clients (stored in SecureStore); web uses HttpOnly cookies. */
  accessToken?: string;
}

export interface HealthPayload {
  status: 'ok' | 'degraded';
  environment: string;
  timestamp: string;
  database: {
    connected: boolean;
    latencyMs?: number;
  };
}
