import type {
  AuthPayload,
  LoginInput,
  PaginationMeta,
  PaginationQuery,
  RegisterInput,
  SessionInfo,
} from '@app/shared';
import { apiRequest } from './apiClient';

export const authApi = {
  async register(input: RegisterInput): Promise<AuthPayload> {
    const res = await apiRequest<AuthPayload>('/api/auth/register', {
      method: 'POST',
      body: input,
    });
    return res.data;
  },

  async login(input: LoginInput): Promise<AuthPayload> {
    const res = await apiRequest<AuthPayload>('/api/auth/login', {
      method: 'POST',
      body: input,
    });
    return res.data;
  },

  async logout(): Promise<{ loggedOut: boolean }> {
    const res = await apiRequest<{ loggedOut: boolean }>('/api/auth/logout', {
      method: 'POST',
    });
    return res.data;
  },

  async me(): Promise<AuthPayload> {
    const res = await apiRequest<AuthPayload>('/api/auth/me');
    return res.data;
  },

  async listSessions(query: Partial<PaginationQuery> = {}): Promise<{
    items: SessionInfo[];
    pagination: PaginationMeta;
  }> {
    const res = await apiRequest<SessionInfo[]>('/api/auth/sessions', {
      query: {
        page: query.page ?? 1,
        limit: query.limit ?? 10,
      },
    });
    return {
      items: res.data,
      pagination: res.meta?.pagination ?? {
        page: 1,
        limit: 10,
        total: res.data.length,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    };
  },

  async revokeSession(sessionId: string): Promise<{ revoked: boolean; sessionId: string }> {
    const res = await apiRequest<{ revoked: boolean; sessionId: string }>(
      `/api/auth/sessions/${encodeURIComponent(sessionId)}`,
      { method: 'DELETE' },
    );
    return res.data;
  },
};
