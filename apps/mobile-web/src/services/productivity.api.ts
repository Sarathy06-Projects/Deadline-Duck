import type {
  CompleteFocusSessionInput,
  CreateGoalInput,
  CreateHabitInput,
  CreateNoteInput,
  CreateTaskInput,
  FocusSessionItem,
  GoalItem,
  GoalMilestoneItem,
  HabitItem,
  InsightsPayload,
  NoteItem,
  OverviewPayload,
  PaginationMeta,
  StartFocusSessionInput,
  SubtaskItem,
  TaskItem,
  TaskQuery,
  UpdateGoalInput,
  UpdateHabitInput,
  UpdateNoteInput,
  UpdateTaskInput,
  UserProgress,
} from '@app/shared';
import { apiRequest } from './apiClient';

export const dashboardApi = {
  async getOverview(): Promise<OverviewPayload> {
    const res = await apiRequest<OverviewPayload>('/api/dashboard/overview');
    return res.data;
  },
  async getInsights(): Promise<InsightsPayload> {
    const res = await apiRequest<InsightsPayload>('/api/dashboard/insights');
    return res.data;
  },
};

export const tasksApi = {
  async list(query: Partial<TaskQuery> = {}): Promise<{
    items: TaskItem[];
    pagination: PaginationMeta;
  }> {
    const res = await apiRequest<TaskItem[]>('/api/tasks', {
      query: {
        page: query.page ?? 1,
        limit: query.limit ?? 25,
        status: query.status,
        priority: query.priority,
        category: query.category,
        myDayOnly: query.myDayOnly,
        goalId: query.goalId,
        search: query.search,
      },
    });
    return {
      items: res.data,
      pagination: res.meta?.pagination ?? {
        page: 1,
        limit: 25,
        total: res.data.length,
        totalPages: 1,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    };
  },

  async create(input: CreateTaskInput): Promise<TaskItem> {
    const res = await apiRequest<{ task: TaskItem }>('/api/tasks', {
      method: 'POST',
      body: input,
    });
    return res.data.task;
  },

  async update(taskId: string, input: UpdateTaskInput): Promise<TaskItem> {
    const res = await apiRequest<{ task: TaskItem }>(`/api/tasks/${encodeURIComponent(taskId)}`, {
      method: 'PATCH',
      body: input,
    });
    return res.data.task;
  },

  async toggle(taskId: string): Promise<{
    task: TaskItem;
    nextOccurrence: TaskItem | null;
    xpEarned: number;
    progress: UserProgress;
  }> {
    const res = await apiRequest<{
      task: TaskItem;
      nextOccurrence: TaskItem | null;
      xpEarned: number;
      progress: UserProgress;
    }>(`/api/tasks/${encodeURIComponent(taskId)}/toggle`, { method: 'POST' });
    return res.data;
  },

  async addSubtask(taskId: string, title: string): Promise<SubtaskItem> {
    const res = await apiRequest<{ subtask: SubtaskItem }>(
      `/api/tasks/${encodeURIComponent(taskId)}/subtasks`,
      { method: 'POST', body: { title } },
    );
    return res.data.subtask;
  },

  async toggleSubtask(subtaskId: string): Promise<SubtaskItem> {
    const res = await apiRequest<{ subtask: SubtaskItem }>(
      `/api/tasks/subtasks/${encodeURIComponent(subtaskId)}/toggle`,
      { method: 'PATCH' },
    );
    return res.data.subtask;
  },

  async remove(taskId: string): Promise<void> {
    await apiRequest(`/api/tasks/${encodeURIComponent(taskId)}`, { method: 'DELETE' });
  },
};

export const habitsApi = {
  async list(): Promise<HabitItem[]> {
    const res = await apiRequest<HabitItem[]>('/api/habits');
    return res.data;
  },

  async create(input: CreateHabitInput): Promise<HabitItem> {
    const res = await apiRequest<{ habit: HabitItem }>('/api/habits', {
      method: 'POST',
      body: input,
    });
    return res.data.habit;
  },

  async update(habitId: string, input: UpdateHabitInput): Promise<HabitItem> {
    const res = await apiRequest<{ habit: HabitItem }>(
      `/api/habits/${encodeURIComponent(habitId)}`,
      { method: 'PATCH', body: input },
    );
    return res.data.habit;
  },

  async toggle(habitId: string, date?: string): Promise<{
    habit: HabitItem;
    completed: boolean;
    xpEarned: number;
    progress: UserProgress;
  }> {
    const res = await apiRequest<{
      habit: HabitItem;
      completed: boolean;
      xpEarned: number;
      progress: UserProgress;
    }>(`/api/habits/${encodeURIComponent(habitId)}/toggle`, {
      method: 'POST',
      body: date ? { date } : {},
    });
    return res.data;
  },

  async remove(habitId: string): Promise<void> {
    await apiRequest(`/api/habits/${encodeURIComponent(habitId)}`, { method: 'DELETE' });
  },
};

export const goalsApi = {
  async list(): Promise<GoalItem[]> {
    const res = await apiRequest<GoalItem[]>('/api/goals');
    return res.data;
  },

  async create(input: CreateGoalInput): Promise<GoalItem> {
    const res = await apiRequest<{ goal: GoalItem }>('/api/goals', {
      method: 'POST',
      body: input,
    });
    return res.data.goal;
  },

  async update(goalId: string, input: UpdateGoalInput): Promise<GoalItem> {
    const res = await apiRequest<{ goal: GoalItem }>(`/api/goals/${encodeURIComponent(goalId)}`, {
      method: 'PATCH',
      body: input,
    });
    return res.data.goal;
  },

  async addMilestone(goalId: string, title: string): Promise<GoalMilestoneItem> {
    const res = await apiRequest<{ milestone: GoalMilestoneItem }>(
      `/api/goals/${encodeURIComponent(goalId)}/milestones`,
      { method: 'POST', body: { title } },
    );
    return res.data.milestone;
  },

  async toggleMilestone(milestoneId: string): Promise<{
    milestone: GoalMilestoneItem;
    xpEarned: number;
    progress: UserProgress;
  }> {
    const res = await apiRequest<{
      milestone: GoalMilestoneItem;
      xpEarned: number;
      progress: UserProgress;
    }>(`/api/goals/milestones/${encodeURIComponent(milestoneId)}/toggle`, { method: 'PATCH' });
    return res.data;
  },

  async remove(goalId: string): Promise<void> {
    await apiRequest(`/api/goals/${encodeURIComponent(goalId)}`, { method: 'DELETE' });
  },
};

export const focusApi = {
  async list(): Promise<{
    sessions: FocusSessionItem[];
    todayMinutes: number;
    weeklyMinutes: number;
    completedSessionsCount: number;
  }> {
    const res = await apiRequest<{
      sessions: FocusSessionItem[];
      todayMinutes: number;
      weeklyMinutes: number;
      completedSessionsCount: number;
    }>('/api/focus');
    return res.data;
  },

  async start(input: StartFocusSessionInput): Promise<FocusSessionItem> {
    const res = await apiRequest<{ session: FocusSessionItem }>('/api/focus/start', {
      method: 'POST',
      body: input,
    });
    return res.data.session;
  },

  async complete(sessionId: string, input: CompleteFocusSessionInput): Promise<{
    session: FocusSessionItem;
    xpEarned: number;
    progress: UserProgress;
  }> {
    const res = await apiRequest<{
      session: FocusSessionItem;
      xpEarned: number;
      progress: UserProgress;
    }>(`/api/focus/${encodeURIComponent(sessionId)}/complete`, {
      method: 'POST',
      body: input,
    });
    return res.data;
  },
};

export const notesApi = {
  async list(filters?: { folder?: string; search?: string }): Promise<NoteItem[]> {
    const res = await apiRequest<NoteItem[]>('/api/notes', { query: filters });
    return res.data;
  },

  async create(input: CreateNoteInput): Promise<NoteItem> {
    const res = await apiRequest<{ note: NoteItem }>('/api/notes', {
      method: 'POST',
      body: input,
    });
    return res.data.note;
  },

  async update(noteId: string, input: UpdateNoteInput): Promise<NoteItem> {
    const res = await apiRequest<{ note: NoteItem }>(`/api/notes/${encodeURIComponent(noteId)}`, {
      method: 'PATCH',
      body: input,
    });
    return res.data.note;
  },

  async convertToTask(noteId: string): Promise<{ note: NoteItem; task: TaskItem }> {
    const res = await apiRequest<{ note: NoteItem; task: TaskItem }>(
      `/api/notes/${encodeURIComponent(noteId)}/convert-to-task`,
      { method: 'POST' },
    );
    return res.data;
  },

  async remove(noteId: string): Promise<void> {
    await apiRequest(`/api/notes/${encodeURIComponent(noteId)}`, { method: 'DELETE' });
  },
};
