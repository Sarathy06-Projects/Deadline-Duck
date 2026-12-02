import { useEffect } from 'react';
import { Platform } from 'react-native';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { LoginInput, RegisterInput } from '@app/shared';
import { ApiClientError } from '@/services/apiClient';
import { authApi } from '@/services/auth.api';
import { queryKeys } from '@/services/queryClient';
import { tokenStorage } from '@/services/tokenStorage';
import { useAuthStore } from '@/stores/authStore';

export function useAuthBootstrap() {
  const isBootstrapped = useAuthStore((s) => s.isBootstrapped);
  const setAuthenticated = useAuthStore((s) => s.setAuthenticated);
  const clearAuth = useAuthStore((s) => s.clearAuth);
  const markBootstrapped = useAuthStore((s) => s.markBootstrapped);

  useEffect(() => {
    if (isBootstrapped) return;
    if (Platform.OS === 'web' && typeof window === 'undefined') {
      return;
    }

    let cancelled = false;

    async function bootstrap() {
      try {
        if (Platform.OS !== 'web') {
          const existingToken = await tokenStorage.getToken();
          if (!existingToken) {
            if (!cancelled) clearAuth();
            return;
          }
        }

        const payload = await authApi.me();
        if (!cancelled) {
          setAuthenticated(payload.user, payload.session);
        }
      } catch (err) {
        if (err instanceof ApiClientError && (err.status === 401 || err.status === 403)) {
          await tokenStorage.clearToken();
        }
        if (!cancelled) {
          clearAuth();
        }
      } finally {
        if (!cancelled) {
          markBootstrapped();
        }
      }
    }

    void bootstrap();

    return () => {
      cancelled = true;
    };
  }, [clearAuth, isBootstrapped, markBootstrapped, setAuthenticated]);

  return { isBootstrapped };
}

export function useLoginMutation() {
  const queryClient = useQueryClient();
  const setAuthenticated = useAuthStore((s) => s.setAuthenticated);

  return useMutation({
    mutationFn: (input: LoginInput) => authApi.login(input),
    onSuccess: async (payload) => {
      if (Platform.OS !== 'web' && payload.accessToken) {
        await tokenStorage.setToken(payload.accessToken);
      }
      setAuthenticated(payload.user, payload.session);
      queryClient.setQueryData(queryKeys.authMe, payload);
      queryClient.setQueryData(queryKeys.userMe, payload.user);
      await queryClient.invalidateQueries({ queryKey: ['auth', 'sessions'] });
    },
  });
}

export function useRegisterMutation() {
  const queryClient = useQueryClient();
  const setAuthenticated = useAuthStore((s) => s.setAuthenticated);

  return useMutation({
    mutationFn: (input: RegisterInput) => authApi.register(input),
    onSuccess: async (payload) => {
      if (Platform.OS !== 'web' && payload.accessToken) {
        await tokenStorage.setToken(payload.accessToken);
      }
      setAuthenticated(payload.user, payload.session);
      queryClient.setQueryData(queryKeys.authMe, payload);
      queryClient.setQueryData(queryKeys.userMe, payload.user);
      await queryClient.invalidateQueries({ queryKey: ['auth', 'sessions'] });
    },
  });
}

export function useLogoutMutation() {
  const queryClient = useQueryClient();
  const clearAuth = useAuthStore((s) => s.clearAuth);

  return useMutation({
    mutationFn: async () => {
      try {
        await authApi.logout();
      } catch (err) {
        if (!(err instanceof ApiClientError && err.status === 401)) {
          throw err;
        }
      }
    },
    onSettled: async () => {
      await tokenStorage.clearToken();
      clearAuth();
      queryClient.clear();
    },
  });
}

export function useSessionsQuery(page = 1, limit = 10) {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: queryKeys.sessions(page, limit),
    queryFn: () => authApi.listSessions({ page, limit }),
    enabled: Boolean(user),
  });
}

export function useRevokeSessionMutation() {
  const queryClient = useQueryClient();
  const currentSessionId = useAuthStore((s) => s.session?.id);
  const clearAuth = useAuthStore((s) => s.clearAuth);

  return useMutation({
    mutationFn: (sessionId: string) => authApi.revokeSession(sessionId),
    onSuccess: async (_data, sessionId) => {
      if (sessionId === currentSessionId) {
        await tokenStorage.clearToken();
        clearAuth();
        queryClient.clear();
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ['auth', 'sessions'] });
    },
  });
}
