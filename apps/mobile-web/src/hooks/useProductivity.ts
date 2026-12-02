import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  CompleteFocusSessionInput,
  CreateGoalInput,
  CreateHabitInput,
  CreateNoteInput,
  CreateTaskInput,
  StartFocusSessionInput,
  TaskQuery,
  UpdateGoalInput,
  UpdateHabitInput,
  UpdateNoteInput,
  UpdateTaskInput,
} from '@app/shared';
import {
  dashboardApi,
  focusApi,
  goalsApi,
  habitsApi,
  notesApi,
  tasksApi,
} from '@/services/productivity.api';
import { queryKeys } from '@/services/queryClient';
import { useAuthStore } from '@/stores/authStore';

function useInvalidateProductivity() {
  const queryClient = useQueryClient();
  return async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: queryKeys.overview }),
      queryClient.invalidateQueries({ queryKey: queryKeys.insights }),
    ]);
  };
}

export function useOverviewQuery() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: queryKeys.overview,
    queryFn: () => dashboardApi.getOverview(),
    enabled: Boolean(user),
  });
}

export function useInsightsQuery() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: queryKeys.insights,
    queryFn: () => dashboardApi.getInsights(),
    enabled: Boolean(user),
  });
}

export function useTasksQuery(query: Partial<TaskQuery> = {}) {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: queryKeys.tasks(query),
    queryFn: () => tasksApi.list(query),
    enabled: Boolean(user),
  });
}

export function useCreateTaskMutation() {
  const queryClient = useQueryClient();
  const invalidateCore = useInvalidateProductivity();
  return useMutation({
    mutationFn: (input: CreateTaskInput) => tasksApi.create(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['tasks'] });
      await queryClient.invalidateQueries({ queryKey: queryKeys.goals });
      await invalidateCore();
    },
  });
}

export function useUpdateTaskMutation() {
  const queryClient = useQueryClient();
  const invalidateCore = useInvalidateProductivity();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateTaskInput }) =>
      tasksApi.update(id, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['tasks'] });
      await queryClient.invalidateQueries({ queryKey: queryKeys.goals });
      await invalidateCore();
    },
  });
}

export function useToggleTaskMutation() {
  const queryClient = useQueryClient();
  const invalidateCore = useInvalidateProductivity();
  return useMutation({
    mutationFn: (taskId: string) => tasksApi.toggle(taskId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['tasks'] });
      await queryClient.invalidateQueries({ queryKey: queryKeys.goals });
      await invalidateCore();
    },
  });
}

export function useAddSubtaskMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ taskId, title }: { taskId: string; title: string }) =>
      tasksApi.addSubtask(taskId, title),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['tasks'] });
      await queryClient.invalidateQueries({ queryKey: queryKeys.overview });
    },
  });
}

export function useToggleSubtaskMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (subtaskId: string) => tasksApi.toggleSubtask(subtaskId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['tasks'] });
      await queryClient.invalidateQueries({ queryKey: queryKeys.overview });
    },
  });
}

export function useDeleteTaskMutation() {
  const queryClient = useQueryClient();
  const invalidateCore = useInvalidateProductivity();
  return useMutation({
    mutationFn: (taskId: string) => tasksApi.remove(taskId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['tasks'] });
      await queryClient.invalidateQueries({ queryKey: queryKeys.goals });
      await invalidateCore();
    },
  });
}

export function useHabitsQuery() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: queryKeys.habits,
    queryFn: () => habitsApi.list(),
    enabled: Boolean(user),
  });
}

export function useCreateHabitMutation() {
  const queryClient = useQueryClient();
  const invalidateCore = useInvalidateProductivity();
  return useMutation({
    mutationFn: (input: CreateHabitInput) => habitsApi.create(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.habits });
      await invalidateCore();
    },
  });
}

export function useUpdateHabitMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateHabitInput }) =>
      habitsApi.update(id, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.habits });
    },
  });
}

export function useToggleHabitMutation() {
  const queryClient = useQueryClient();
  const invalidateCore = useInvalidateProductivity();
  return useMutation({
    mutationFn: ({ id, date }: { id: string; date?: string }) => habitsApi.toggle(id, date),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.habits });
      await invalidateCore();
    },
  });
}

export function useDeleteHabitMutation() {
  const queryClient = useQueryClient();
  const invalidateCore = useInvalidateProductivity();
  return useMutation({
    mutationFn: (habitId: string) => habitsApi.remove(habitId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.habits });
      await invalidateCore();
    },
  });
}

export function useGoalsQuery() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: queryKeys.goals,
    queryFn: () => goalsApi.list(),
    enabled: Boolean(user),
  });
}

export function useCreateGoalMutation() {
  const queryClient = useQueryClient();
  const invalidateCore = useInvalidateProductivity();
  return useMutation({
    mutationFn: (input: CreateGoalInput) => goalsApi.create(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.goals });
      await invalidateCore();
    },
  });
}

export function useUpdateGoalMutation() {
  const queryClient = useQueryClient();
  const invalidateCore = useInvalidateProductivity();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateGoalInput }) =>
      goalsApi.update(id, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.goals });
      await invalidateCore();
    },
  });
}

export function useAddMilestoneMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ goalId, title }: { goalId: string; title: string }) =>
      goalsApi.addMilestone(goalId, title),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.goals });
      await queryClient.invalidateQueries({ queryKey: queryKeys.overview });
    },
  });
}

export function useToggleMilestoneMutation() {
  const queryClient = useQueryClient();
  const invalidateCore = useInvalidateProductivity();
  return useMutation({
    mutationFn: (milestoneId: string) => goalsApi.toggleMilestone(milestoneId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.goals });
      await invalidateCore();
    },
  });
}

export function useDeleteGoalMutation() {
  const queryClient = useQueryClient();
  const invalidateCore = useInvalidateProductivity();
  return useMutation({
    mutationFn: (goalId: string) => goalsApi.remove(goalId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.goals });
      await invalidateCore();
    },
  });
}

export function useFocusQuery() {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: queryKeys.focus,
    queryFn: () => focusApi.list(),
    enabled: Boolean(user),
  });
}

export function useStartFocusMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: StartFocusSessionInput) => focusApi.start(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.focus });
    },
  });
}

export function useCompleteFocusMutation() {
  const queryClient = useQueryClient();
  const invalidateCore = useInvalidateProductivity();
  return useMutation({
    mutationFn: ({
      sessionId,
      input,
    }: {
      sessionId: string;
      input: CompleteFocusSessionInput;
    }) => focusApi.complete(sessionId, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: queryKeys.focus });
      await invalidateCore();
    },
  });
}

export function useNotesQuery(filters?: { folder?: string; search?: string }) {
  const user = useAuthStore((s) => s.user);
  return useQuery({
    queryKey: queryKeys.notes(filters),
    queryFn: () => notesApi.list(filters),
    enabled: Boolean(user),
  });
}

export function useCreateNoteMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateNoteInput) => notesApi.create(input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['notes'] });
    },
  });
}

export function useUpdateNoteMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateNoteInput }) =>
      notesApi.update(id, input),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['notes'] });
    },
  });
}

export function useConvertNoteToTaskMutation() {
  const queryClient = useQueryClient();
  const invalidateCore = useInvalidateProductivity();
  return useMutation({
    mutationFn: (noteId: string) => notesApi.convertToTask(noteId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['notes'] });
      await queryClient.invalidateQueries({ queryKey: ['tasks'] });
      await invalidateCore();
    },
  });
}

export function useDeleteNoteMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (noteId: string) => notesApi.remove(noteId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['notes'] });
    },
  });
}
