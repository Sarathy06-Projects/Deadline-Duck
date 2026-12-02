import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  TASK_XP_BY_PRIORITY,
  type EnergyLevel,
  type TaskItem,
  type TaskPriority,
  type TaskRecurrence,
} from '@app/shared';
import { PriorityChip } from '@/components/gamified';
import {
  Button,
  Checkbox,
  ConfirmDialog,
  Dropdown,
  EmptyState,
  ErrorState,
  Input,
  LoadingIndicator,
  Modal,
  RadioGroup,
  Tabs,
  Textarea,
} from '@/components/ui';
import {
  useAddSubtaskMutation,
  useCreateTaskMutation,
  useDeleteTaskMutation,
  useGoalsQuery,
  useTasksQuery,
  useToggleSubtaskMutation,
  useToggleTaskMutation,
  useUpdateTaskMutation,
} from '@/hooks/useProductivity';
import { useToast } from '@/hooks/useToast';
import { useTheme } from '@/theme/ThemeProvider';
import { minTouchTarget } from '@/theme/tokens';

export function TasksView() {
  const theme = useTheme();
  const { showToast } = useToast();

  const [statusFilter, setStatusFilter] = useState<'pending' | 'completed' | 'all'>('pending');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [energyLevel, setEnergyLevel] = useState<EnergyLevel>('medium');
  const [recurrence, setRecurrence] = useState<TaskRecurrence>('none');
  const [category, setCategory] = useState('General');
  const [estimatedMinutes, setEstimatedMinutes] = useState('25');
  const [duePreset, setDuePreset] = useState<'today' | 'tomorrow' | 'week' | 'none'>('today');
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [isMyDay, setIsMyDay] = useState(true);
  const [subtaskDraft, setSubtaskDraft] = useState('');
  const [pendingSubtasks, setPendingSubtasks] = useState<string[]>([]);

  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
  const [sheetSubtaskDraft, setSheetSubtaskDraft] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<TaskItem | null>(null);

  const tasksQuery = useTasksQuery({
    page,
    limit: 12,
    status: statusFilter,
    priority: priorityFilter,
    search: search.trim() || undefined,
  });
  const goalsQuery = useGoalsQuery();

  const createTask = useCreateTaskMutation();
  const toggleTask = useToggleTaskMutation();
  const updateTask = useUpdateTaskMutation();
  const deleteTask = useDeleteTaskMutation();
  const addSubtask = useAddSubtaskMutation();
  const toggleSubtask = useToggleSubtaskMutation();

  const selectedTask =
    (tasksQuery.data?.items ?? []).find((t) => t.id === selectedTaskId) ?? null;

  const resolveDueDateIso = (preset: typeof duePreset): string | null => {
    if (preset === 'none') return null;
    const d = new Date();
    if (preset === 'tomorrow') d.setDate(d.getDate() + 1);
    if (preset === 'week') d.setDate(d.getDate() + 7);
    d.setHours(18, 0, 0, 0);
    return d.toISOString();
  };

  const handleCreateTask = async () => {
    if (!title.trim()) return;
    try {
      await createTask.mutateAsync({
        title: title.trim(),
        description: description.trim() || undefined,
        priority,
        energyLevel,
        category: category.trim() || 'General',
        tags: [],
        dueDate: resolveDueDateIso(duePreset),
        estimatedMinutes: Math.max(5, Number(estimatedMinutes) || 25),
        recurrence,
        isMyDay,
        goalId: selectedGoalId,
        subtasks: pendingSubtasks.map((s) => ({ title: s })),
      });
      showToast({
        title: 'Task added',
        description: `+${TASK_XP_BY_PRIORITY[priority]} XP upon completion.`,
        variant: 'success',
      });
      setTitle('');
      setDescription('');
      setPendingSubtasks([]);
      setSubtaskDraft('');
      setCreateOpen(false);
    } catch (err) {
      showToast({
        title: 'Create failed',
        description: err instanceof Error ? err.message : 'Unable to create task',
        variant: 'error',
      });
    }
  };

  const handleToggle = async (task: TaskItem) => {
    try {
      const res = await toggleTask.mutateAsync(task.id);
      if (res.xpEarned > 0) {
        showToast({
          title: `+${res.xpEarned} XP Earned`,
          description: res.nextOccurrence
            ? `Next ${task.recurrence} occurrence scheduled.`
            : `Level ${res.progress.level} • ${res.progress.rankTitle}`,
          variant: 'success',
        });
      }
    } catch (err) {
      showToast({
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'Unable to toggle task',
        variant: 'error',
      });
    }
  };

  const handlePostpone = async (task: TaskItem) => {
    try {
      await updateTask.mutateAsync({
        id: task.id,
        input: { postponeByDays: 1 },
      });
      showToast({
        title: 'Moved +1 day',
        variant: 'info',
      });
    } catch (err) {
      showToast({
        title: 'Reschedule failed',
        description: err instanceof Error ? err.message : 'Unable to postpone task',
        variant: 'error',
      });
    }
  };

  const handleAddSheetSubtask = async () => {
    if (!selectedTask) return;
    const text = sheetSubtaskDraft.trim();
    if (!text) return;
    await addSubtask.mutateAsync({ taskId: selectedTask.id, title: text });
    setSheetSubtaskDraft('');
  };

  const goalOptions = [
    { label: 'No linked goal', value: '' },
    ...(goalsQuery.data ?? []).map((g) => ({ label: g.title, value: g.id })),
  ];

  const badgePaletteForPriority = (p: TaskPriority): { bg: string; icon: keyof typeof Ionicons.glyphMap } => {
    if (p === 'urgent') return { bg: theme.colors.pastelPeach, icon: 'flame-outline' };
    if (p === 'high') return { bg: theme.colors.pastelLavender, icon: 'flash-outline' };
    if (p === 'medium') return { bg: theme.colors.pastelSky, icon: 'layers-outline' };
    return { bg: theme.colors.pastelSage, icon: 'leaf-outline' };
  };

  return (
    <View style={styles.container}>
      <Tabs
        activeKey={statusFilter}
        onChange={(val) => {
          setStatusFilter(val);
          setPage(1);
        }}
        items={[
          { key: 'pending', label: 'Pending' },
          { key: 'completed', label: 'Completed' },
          { key: 'all', label: 'All' },
        ]}
      />

      <View style={styles.searchActionRow}>
        <View style={{ flex: 1 }}>
          <Input
            placeholder="Search tasks..."
            value={search}
            onChangeText={(v) => {
              setSearch(v);
              setPage(1);
            }}
          />
        </View>
        <Button
          label="Detailed"
          variant="outline"
          size="sm"
          leftIcon={<Ionicons name="options-outline" size={15} color={theme.colors.primary} />}
          onPress={() => setCreateOpen(true)}
        />
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.chipRow}
      >
        {(
          [
            { key: 'all', label: 'All' },
            { key: 'urgent', label: 'Urgent' },
            { key: 'high', label: 'High' },
            { key: 'medium', label: 'Medium' },
            { key: 'low', label: 'Low' },
          ] as const
        ).map((chip) => {
          const active = priorityFilter === chip.key;
          return (
            <Pressable
              key={chip.key}
              onPress={() => {
                setPriorityFilter(chip.key);
                setPage(1);
              }}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? theme.colors.primary : theme.colors.surface,
                  borderColor: active ? theme.colors.primary : theme.colors.border,
                },
              ]}
            >
              <Text
                style={[
                  theme.typography.caption,
                  {
                    color: active ? theme.colors.primaryForeground : theme.colors.text,
                    fontWeight: '600',
                  },
                ]}
              >
                {chip.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {tasksQuery.isLoading ? (
        <LoadingIndicator label="Loading tasks..." />
      ) : tasksQuery.isError ? (
        <ErrorState
          message={tasksQuery.error.message}
          onRetry={() => tasksQuery.refetch()}
        />
      ) : !tasksQuery.data || tasksQuery.data.items.length === 0 ? (
        <EmptyState
          title="No matching tasks"
          description="Tap + or Detailed to create your next task."
          actionLabel="Create Task"
          onAction={() => setCreateOpen(true)}
        />
      ) : (
        <View style={styles.taskList}>
          {tasksQuery.data.items.map((task) => {
            const done = task.status === 'completed';
            const badge = badgePaletteForPriority(task.priority);
            const stepsDone = task.subtasks.filter((s) => s.isCompleted).length;
            const dueFormatted = task.dueDate
              ? new Date(task.dueDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
              : null;

            return (
              <View
                key={task.id}
                style={[
                  styles.cleanCard,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                    borderRadius: theme.radii.xl,
                  },
                  theme.elevation('sm'),
                ]}
              >
                <View style={[styles.pastelBadge, { backgroundColor: badge.bg }]}>
                  <Ionicons name={badge.icon} size={18} color={theme.colors.text} />
                </View>

                <Pressable
                  onPress={() => setSelectedTaskId(task.id)}
                  style={styles.cardBody}
                >
                  <Text
                    numberOfLines={1}
                    style={[
                      theme.typography.label,
                      {
                        fontSize: 15,
                        color: done ? theme.colors.textMuted : theme.colors.text,
                        textDecorationLine: done ? 'line-through' : 'none',
                      },
                    ]}
                  >
                    {task.title}
                  </Text>
                  <Text numberOfLines={1} style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                    {task.estimatedMinutes}m
                    {dueFormatted ? ` • ${dueFormatted}` : ''}
                    {task.subtasks.length > 0 ? ` • ${stepsDone}/${task.subtasks.length} steps` : ''}
                    {` • +${TASK_XP_BY_PRIORITY[task.priority]} XP`}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => {
                    void handleToggle(task);
                  }}
                  accessibilityRole="checkbox"
                  accessibilityLabel={task.title}
                  accessibilityState={{ checked: done }}
                  style={styles.checkHit}
                >
                  <View
                    style={[
                      styles.checkCircle,
                      done
                        ? { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }
                        : { borderColor: theme.colors.borderStrong },
                    ]}
                  >
                    {done ? (
                      <Ionicons name="checkmark" size={14} color={theme.colors.primaryForeground} />
                    ) : null}
                  </View>
                </Pressable>
              </View>
            );
          })}

          {tasksQuery.data.pagination.totalPages > 1 ? (
            <View style={styles.pagination}>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                Page {tasksQuery.data.pagination.page} of {tasksQuery.data.pagination.totalPages}
              </Text>
              <View style={styles.pageBtns}>
                <Button
                  label="Prev"
                  variant="outline"
                  size="sm"
                  disabled={!tasksQuery.data.pagination.hasPreviousPage}
                  onPress={() => setPage((p) => Math.max(1, p - 1))}
                />
                <Button
                  label="Next"
                  variant="outline"
                  size="sm"
                  disabled={!tasksQuery.data.pagination.hasNextPage}
                  onPress={() => setPage((p) => p + 1)}
                />
              </View>
            </View>
          ) : null}
        </View>
      )}

      {/* Task Details & Subtasks Sheet Modal */}
      <Modal
        visible={Boolean(selectedTask)}
        onClose={() => {
          setSelectedTaskId(null);
          setSheetSubtaskDraft('');
        }}
        title={selectedTask?.title}
        description={
          selectedTask
            ? `${selectedTask.category} • ${selectedTask.estimatedMinutes}m • +${TASK_XP_BY_PRIORITY[selectedTask.priority]} XP`
            : undefined
        }
        footer={
          selectedTask ? (
            <View style={styles.detailFooter}>
              <Button
                label="Delete"
                variant="ghost"
                size="sm"
                onPress={() => {
                  const target = selectedTask;
                  setSelectedTaskId(null);
                  setDeleteTarget(target);
                }}
              />
              <View style={styles.detailFooterRight}>
                {selectedTask.status !== 'completed' ? (
                  <Button
                    label="+1d"
                    variant="outline"
                    size="sm"
                    onPress={() => {
                      void handlePostpone(selectedTask);
                    }}
                  />
                ) : null}
                <Button
                  label={selectedTask.isMyDay ? 'In Today' : 'Pin Today'}
                  variant="secondary"
                  size="sm"
                  onPress={() => {
                    void updateTask.mutateAsync({
                      id: selectedTask.id,
                      input: { isMyDay: !selectedTask.isMyDay },
                    });
                  }}
                />
              </View>
            </View>
          ) : undefined
        }
      >
        {selectedTask ? (
          <View style={styles.modalStack}>
            <View style={styles.detailBadges}>
              <PriorityChip priority={selectedTask.priority} />
              {selectedTask.recurrence !== 'none' ? (
                <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                  Repeats {selectedTask.recurrence}
                </Text>
              ) : null}
            </View>

            {selectedTask.description ? (
              <Text style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}>
                {selectedTask.description}
              </Text>
            ) : null}

            <View style={styles.subtaskSection}>
              <Text style={[theme.typography.label, { color: theme.colors.text }]}>Steps</Text>
              {selectedTask.subtasks.map((sub) => (
                <Pressable
                  key={sub.id}
                  onPress={() => {
                    void toggleSubtask.mutateAsync(sub.id);
                  }}
                  accessibilityRole="checkbox"
                  accessibilityLabel={sub.title}
                  accessibilityState={{ checked: sub.isCompleted }}
                  style={styles.subtaskRow}
                >
                  <Ionicons
                    name={sub.isCompleted ? 'checkmark-circle' : 'ellipse-outline'}
                    size={20}
                    color={sub.isCompleted ? theme.colors.primary : theme.colors.textMuted}
                  />
                  <Text
                    style={[
                      theme.typography.bodySmall,
                      {
                        color: sub.isCompleted ? theme.colors.textMuted : theme.colors.text,
                        textDecorationLine: sub.isCompleted ? 'line-through' : 'none',
                        flex: 1,
                      },
                    ]}
                  >
                    {sub.title}
                  </Text>
                </Pressable>
              ))}

              <View style={styles.inlineAddRow}>
                <View style={{ flex: 1 }}>
                  <Input
                    placeholder="Add step..."
                    value={sheetSubtaskDraft}
                    onChangeText={setSheetSubtaskDraft}
                    onSubmitEditing={() => {
                      void handleAddSheetSubtask();
                    }}
                  />
                </View>
                <Button
                  label="Add"
                  variant="secondary"
                  size="sm"
                  onPress={() => {
                    void handleAddSheetSubtask();
                  }}
                />
              </View>
            </View>
          </View>
        ) : null}
      </Modal>

      {/* Detailed Task Creation Modal */}
      <Modal
        visible={createOpen}
        onClose={() => setCreateOpen(false)}
        title="New Task"
        description="Assign priority, recurrence, energy, and steps."
        footer={
          <View style={styles.modalFooter}>
            <Button
              label="Cancel"
              variant="outline"
              size="sm"
              onPress={() => setCreateOpen(false)}
            />
            <Button
              label="Create Task"
              size="sm"
              loading={createTask.isPending}
              disabled={!title.trim()}
              onPress={() => {
                void handleCreateTask();
              }}
            />
          </View>
        }
      >
        <View style={styles.modalStack}>
          <Input
            label="Task title"
            placeholder="e.g. Ship weekly release notes"
            value={title}
            onChangeText={setTitle}
          />

          <Textarea
            label="Description"
            placeholder="Optional details..."
            value={description}
            onChangeText={setDescription}
            minHeight={72}
          />

          <RadioGroup<TaskPriority>
            label="Priority"
            direction="horizontal"
            value={priority}
            onChange={setPriority}
            options={[
              { value: 'low', label: 'Low' },
              { value: 'medium', label: 'Medium' },
              { value: 'high', label: 'High' },
              { value: 'urgent', label: 'Urgent' },
            ]}
          />

          <RadioGroup<EnergyLevel>
            label="Energy Required"
            direction="horizontal"
            value={energyLevel}
            onChange={setEnergyLevel}
            options={[
              { value: 'low', label: 'Low' },
              { value: 'medium', label: 'Medium' },
              { value: 'high', label: 'High' },
            ]}
          />

          <Dropdown
            label="Due Window"
            value={duePreset}
            onChange={setDuePreset}
            options={[
              { label: 'Today (6:00 PM)', value: 'today' },
              { label: 'Tomorrow', value: 'tomorrow' },
              { label: 'Next 7 Days', value: 'week' },
              { label: 'No Deadline', value: 'none' },
            ]}
          />

          <Dropdown
            label="Recurrence"
            value={recurrence}
            onChange={setRecurrence}
            options={[
              { label: 'One-time', value: 'none' },
              { label: 'Daily', value: 'daily' },
              { label: 'Weekly', value: 'weekly' },
              { label: 'Monthly', value: 'monthly' },
            ]}
          />

          <Dropdown
            label="Link to Goal"
            value={selectedGoalId ?? ''}
            onChange={(val) => setSelectedGoalId(val ? val : null)}
            options={goalOptions}
          />

          <View style={styles.rowInputs}>
            <View style={{ flex: 1 }}>
              <Input label="Category" value={category} onChangeText={setCategory} />
            </View>
            <View style={{ width: 120 }}>
              <Input
                label="Est. mins"
                keyboardType="numeric"
                value={estimatedMinutes}
                onChangeText={setEstimatedMinutes}
              />
            </View>
          </View>

          <View style={styles.inlineAddRow}>
            <View style={{ flex: 1 }}>
              <Input
                label="Initial steps"
                placeholder="Add step..."
                value={subtaskDraft}
                onChangeText={setSubtaskDraft}
              />
            </View>
            <Button
              label="Add"
              variant="secondary"
              size="sm"
              onPress={() => {
                if (!subtaskDraft.trim()) return;
                setPendingSubtasks((prev) => [...prev, subtaskDraft.trim()]);
                setSubtaskDraft('');
              }}
            />
          </View>

          {pendingSubtasks.map((s, idx) => (
            <Text key={`${s}-${idx}`} style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
              • {s}
            </Text>
          ))}

          <Checkbox checked={isMyDay} onChange={setIsMyDay} label="Include in Today" />
        </View>
      </Modal>

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title="Delete task?"
        message={`Remove "${deleteTarget?.title ?? ''}" permanently?`}
        confirmLabel="Delete"
        destructive
        loading={deleteTask.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteTask.mutateAsync(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 12,
  },
  searchActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  chipRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  taskList: {
    gap: 10,
  },
  cleanCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 12,
    minHeight: 66,
  },
  pastelBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: {
    flex: 1,
    gap: 2,
  },
  checkHit: {
    minWidth: minTouchTarget,
    minHeight: minTouchTarget,
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    paddingTop: 4,
  },
  pageBtns: {
    flexDirection: 'row',
    gap: 8,
  },
  modalStack: {
    gap: 14,
  },
  detailBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  subtaskSection: {
    gap: 8,
  },
  subtaskRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 36,
  },
  inlineAddRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
  },
  detailFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  detailFooterRight: {
    flexDirection: 'row',
    gap: 8,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
  rowInputs: {
    flexDirection: 'row',
    gap: 10,
  },
});
