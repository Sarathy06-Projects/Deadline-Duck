import type {
  PaginationMeta,
  PaginationQuery,
  UpdateProfileInput,
  UserPublic,
} from '@app/shared';
import { apiRequest } from './apiClient';

export const userApi = {
  async getMe(): Promise<UserPublic> {
    const res = await apiRequest<{ user: UserPublic }>('/api/users/me');
    return res.data.user;
  },

  async updateMe(input: UpdateProfileInput): Promise<UserPublic> {
    const res = await apiRequest<{ user: UserPublic }>('/api/users/me', {
      method: 'PATCH',
      body: input,
    });
    return res.data.user;
  },

  async listDirectory(query: Partial<PaginationQuery> = {}): Promise<{
    items: UserPublic[];
    pagination: PaginationMeta;
  }> {
    const res = await apiRequest<UserPublic[]>('/api/users', {
      query: {
        page: query.page ?? 1,
        limit: query.limit ?? 10,
        search: query.search,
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
};
