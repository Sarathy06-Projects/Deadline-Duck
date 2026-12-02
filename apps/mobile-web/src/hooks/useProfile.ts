import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { UpdateProfileInput } from '@app/shared';
import { healthApi } from '@/services/health.api';
import { queryKeys } from '@/services/queryClient';
import { userApi } from '@/services/user.api';
import { useAuthStore } from '@/stores/authStore';

export function useHealthQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.health,
    queryFn: () => healthApi.check(),
    enabled,
    staleTime: 30_000,
  });
}

export function useProfileQuery() {
  const authUser = useAuthStore((s) => s.user);
  const updateUser = useAuthStore((s) => s.updateUser);

  return useQuery({
    queryKey: queryKeys.userMe,
    queryFn: async () => {
      const user = await userApi.getMe();
      updateUser(user);
      return user;
    },
    enabled: Boolean(authUser),
    initialData: authUser ?? undefined,
  });
}

export function useUpdateProfileMutation() {
  const queryClient = useQueryClient();
  const updateUser = useAuthStore((s) => s.updateUser);

  return useMutation({
    mutationFn: (input: UpdateProfileInput) => userApi.updateMe(input),
    onSuccess: async (updatedUser) => {
      updateUser(updatedUser);
      queryClient.setQueryData(queryKeys.userMe, updatedUser);
      await queryClient.invalidateQueries({ queryKey: queryKeys.authMe });
    },
  });
}

export function useUserDirectoryQuery(page: number, limit: number, search?: string) {
  const authUser = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: queryKeys.userDirectory(page, limit, search),
    queryFn: () => userApi.listDirectory({ page, limit, search }),
    enabled: authUser?.role === 'admin',
  });
}
