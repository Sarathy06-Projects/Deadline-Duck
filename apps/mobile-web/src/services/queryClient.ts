import { QueryClient } from '@tanstack/react-query';
import { ApiClientError } from './apiClient';

export const queryKeys = {
  health: ['health'] as const,
  authMe: ['auth', 'me'] as const,
  sessions: (page: number, limit: number) => ['auth', 'sessions', { page, limit }] as const,
  userMe: ['users', 'me'] as const,
  userDirectory: (page: number, limit: number, search?: string) =>
    ['users', 'directory', { page, limit, search: search ?? '' }] as const,
  overview: ['dashboard', 'overview'] as const,
  insights: ['dashboard', 'insights'] as const,
  tasks: (filters?: Record<string, unknown>) => ['tasks', filters ?? {}] as const,
  habits: ['habits'] as const,
  goals: ['goals'] as const,
  focus: ['focus'] as const,
  notes: (filters?: Record<string, unknown>) => ['notes', filters ?? {}] as const,
};

export function createAppQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30 * 1000,
        gcTime: 10 * 60 * 1000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) => {
          if (error instanceof ApiClientError) {
            if (error.status >= 400 && error.status < 500) {
              return false;
            }
          }
          return failureCount < 2;
        },
      },
      mutations: {
        retry: false,
      },
    },
  });
}
