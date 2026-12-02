import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { TaskItem } from '@app/shared';
import {
  Button,
  Dropdown,
  EmptyState,
  ErrorState,
  LoadingIndicator,
  Modal,
  Tabs,
} from '@/components/ui';
import {
  useTasksQuery,
  useToggleTaskMutation,
  useUpdateTaskMutation,
} from '@/hooks/useProductivity';
import { useToast } from '@/hooks/useToast';
import { useTheme } from '@/theme/ThemeProvider';

type CalendarMode = 'schedule' | 'anytime' | 'weekly' | 'monthly';
type AnytimeFilter = 'all' | 'quick' | 'high';

const TIME_SLOTS = [
  { label: '09:00 AM — Morning Focus', hour: 9 },
  { label: '11:00 AM — Deep Block', hour: 11 },
  { label: '02:00 PM — Afternoon Sprint', hour: 14 },
  { label: '04:30 PM — Review & Wrap', hour: 16 },
];

export function PlannerView() {
  const theme = useTheme();
  const { showToast } = useToast();

  const [mode, setMode] = useState<CalendarMode>('schedule');
  const [anytimeFilter, setAnytimeFilter] = useState<AnytimeFilter>('all');
  const [selectedDateIso, setSelectedDateIso] = useState(() => new Date().toISOString().slice(0, 10));
  const [reviewOpen, setReviewOpen] = useState(false);
  const [scheduleTarget, setScheduleTarget] = useState<TaskItem | null>(null);
  const [chosenSlotHour, setChosenSlotHour] = useState<string>('9');

  const tasksQuery = useTasksQuery({ page: 1, limit: 50, status: 'all' });
  const updateTask = useUpdateTaskMutation();
  const toggleTask = useToggleTaskMutation();

  const weekDates = useMemo(() => {
    const out: { iso: string; shortLabel: string; dayNum: string }[] = [];
    const base = new Date();
    for (let i = 0; i < 7; i += 1) {
      const d = new Date(base);
      d.setDate(base.getDate() + i);
      out.push({
        iso: d.toISOString().slice(0, 10),
        shortLabel: d.toLocaleDateString(undefined, { weekday: 'short' }),
        dayNum: String(d.getDate()),
      });
    }
    return out;
  }, []);

  const monthDates = useMemo(() => {
    const out: { iso: string; dayNum: string }[] = [];
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    for (let day = 1; day <= daysInMonth; day += 1) {
      const d = new Date(Date.UTC(year, month, day));
      out.push({ iso: d.toISOString().slice(0, 10), dayNum: String(day) });
    }
    return out;
  }, []);

  const tasks = useMemo(() => tasksQuery.data?.items ?? [], [tasksQuery.data?.items]);

  const tasksForSelectedDay = useMemo(() => {
    const todayIso = new Date().toISOString().slice(0, 10);
    return tasks
      .filter((t) => {
        const schedDay = t.scheduledStart?.slice(0, 10);
        const dueDay = t.dueDate?.slice(0, 10);
        return schedDay === selectedDateIso || dueDay === selectedDateIso || (selectedDateIso === todayIso && t.isMyDay);
      })
      .sort((a, b) => {
        const aTime = a.scheduledStart ?? '9999';
        const bTime = b.scheduledStart ?? '9999';
        return aTime.localeCompare(bTime);
      });
  }, [selectedDateIso, tasks]);

  const filteredAnytimeTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (anytimeFilter === 'quick') return t.estimatedMinutes <= 15;
      if (anytimeFilter === 'high') return t.priority === 'high' || t.priority === 'urgent';
      return true;
    });
  }, [anytimeFilter, tasks]);

  const conflictIds = useMemo(() => {
    const scheduled = tasksForSelectedDay
      .filter((t) => t.scheduledStart && t.scheduledEnd)
      .map((t) => ({
        id: t.id,
        start: new Date(t.scheduledStart!).getTime(),
        end: new Date(t.scheduledEnd!).getTime(),
      }));
    const conflicts = new Set<string>();
    for (let i = 0; i < scheduled.length; i += 1) {
      for (let j = i + 1; j < scheduled.length; j += 1) {
        const a = scheduled[i]!;
        const b = scheduled[j]!;
        if (a.start < b.end && b.start < a.end) {
          conflicts.add(a.id);
          conflicts.add(b.id);
        }
      }
    }
    return conflicts;
  }, [tasksForSelectedDay]);

  const handleAssignTimeBlock = async () => {
    if (!scheduleTarget) return;
    const hour = Number(chosenSlotHour);
    const start = new Date(`${selectedDateIso}T${String(hour).padStart(2, '0')}:00:00.000Z`);
    const end = new Date(start.getTime() + scheduleTarget.estimatedMinutes * 60 * 1000);

    try {
      await updateTask.mutateAsync({
        id: scheduleTarget.id,
        input: {
          scheduledStart: start.toISOString(),
          scheduledEnd: end.toISOString(),
          dueDate: scheduleTarget.dueDate ?? start.toISOString(),
          isMyDay: true,
        },
      });
      showToast({
        title: 'Time block scheduled',
        description: `${scheduleTarget.title} scheduled on ${selectedDateIso}`,
        variant: 'success',
      });
      setScheduleTarget(null);
    } catch (err) {
      showToast({
        title: 'Schedule failed',
        description: err instanceof Error ? err.message : 'Could not update schedule',
        variant: 'error',
      });
    }
  };

  const completedCount = tasksForSelectedDay.filter((t) => t.status === 'completed').length;
  const pendingSelected = tasksForSelectedDay.filter((t) => t.status === 'pending');

  const pastelCycle = [
    theme.colors.pastelLavender,
    theme.colors.pastelPeach,
    theme.colors.pastelSky,
    theme.colors.pastelSage,
  ];
  const iconCycle: (keyof typeof Ionicons.glyphMap)[] = [
    'sunny-outline',
    'mail-outline',
    'laptop-outline',
    'leaf-outline',
  ];

  const todayAnytime = filteredAnytimeTasks.filter((t) => t.isMyDay);
  const upcomingAnytime = filteredAnytimeTasks.filter((t) => !t.isMyDay);

  const renderAnytimeRow = (task: TaskItem, idx: number) => {
    const done = task.status === 'completed';
    const circleBg = pastelCycle[idx % pastelCycle.length];
    const iconName = iconCycle[idx % iconCycle.length]!;
    return (
      <Pressable
        key={task.id}
        onPress={() => {
          void toggleTask.mutateAsync(task.id);
        }}
        accessibilityRole="checkbox"
        accessibilityLabel={task.title}
        accessibilityState={{ checked: done }}
        style={({ pressed }) => [
          styles.anytimeCard,
          {
            backgroundColor: pressed ? theme.colors.surfaceMuted : theme.colors.surface,
            borderColor: theme.colors.border,
            borderRadius: theme.radii.xl,
          },
          theme.elevation('sm'),
        ]}
      >
        <View style={[styles.iconCircle, { backgroundColor: circleBg }]}>
          <Ionicons name={iconName} size={18} color={theme.colors.text} />
        </View>
        <View style={styles.anytimeInfo}>
          <Text
            numberOfLines={1}
            style={[
              theme.typography.label,
              {
                color: done ? theme.colors.textMuted : theme.colors.text,
                textDecorationLine: done ? 'line-through' : 'none',
              },
            ]}
          >
            {task.title}
          </Text>
          <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
            {task.estimatedMinutes} min
            {task.dueDate ? ` • by ${new Date(task.dueDate).toLocaleDateString()}` : ` • ${task.category}`}
          </Text>
        </View>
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
    );
  };

  return (
    <View style={styles.container}>
      <Tabs<CalendarMode>
        activeKey={mode}
        onChange={setMode}
        items={[
          { key: 'schedule', label: 'Schedule' },
          { key: 'anytime', label: 'Anytime' },
          { key: 'weekly', label: 'Week' },
          { key: 'monthly', label: 'Month' },
        ]}
      />

      <View style={styles.subHeaderRow}>
        <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
          {selectedDateIso} • {tasksForSelectedDay.length} item(s)
        </Text>
        <Button
          label="Daily Review"
          variant="outline"
          size="sm"
          leftIcon={<Ionicons name="moon-outline" size={14} color={theme.colors.primary} />}
          onPress={() => setReviewOpen(true)}
        />
      </View>

      {mode === 'weekly' ? (
        <View style={styles.weekRow}>
          {weekDates.map((d) => {
            const active = d.iso === selectedDateIso;
            const count = tasks.filter(
              (t) => t.dueDate?.slice(0, 10) === d.iso || t.scheduledStart?.slice(0, 10) === d.iso,
            ).length;
            return (
              <Button
                key={d.iso}
                label={`${d.shortLabel} ${d.dayNum} (${count})`}
                size="sm"
                variant={active ? 'primary' : 'outline'}
                onPress={() => setSelectedDateIso(d.iso)}
              />
            );
          })}
        </View>
      ) : null}

      {mode === 'monthly' ? (
        <View style={styles.monthGrid}>
          {monthDates.map((d) => {
            const active = d.iso === selectedDateIso;
            const count = tasks.filter(
              (t) => t.dueDate?.slice(0, 10) === d.iso || t.scheduledStart?.slice(0, 10) === d.iso,
            ).length;
            return (
              <View key={d.iso} style={styles.monthCell}>
                <Button
                  label={count > 0 ? `${d.dayNum} • ${count}` : d.dayNum}
                  size="sm"
                  variant={active ? 'primary' : 'outline'}
                  onPress={() => setSelectedDateIso(d.iso)}
                />
              </View>
            );
          })}
        </View>
      ) : null}

      {mode === 'anytime' ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {(
            [
              { key: 'all', label: 'All Tasks', icon: 'layers-outline' },
              { key: 'quick', label: 'Less than 15 min', icon: 'flash-outline' },
              { key: 'high', label: 'High XP', icon: 'flame-outline' },
            ] as const
          ).map((chip) => {
            const active = anytimeFilter === chip.key;
            return (
              <Pressable
                key={chip.key}
                onPress={() => setAnytimeFilter(chip.key)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? theme.colors.primary : theme.colors.surface,
                    borderColor: active ? theme.colors.primary : theme.colors.border,
                  },
                ]}
              >
                <Ionicons
                  name={chip.icon}
                  size={14}
                  color={active ? theme.colors.primaryForeground : theme.colors.textSecondary}
                />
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
      ) : null}

      {tasksQuery.isLoading ? (
        <LoadingIndicator label="Loading planner..." />
      ) : tasksQuery.isError ? (
        <ErrorState message={tasksQuery.error.message} onRetry={() => tasksQuery.refetch()} />
      ) : mode === 'anytime' ? (
        <View style={styles.anytimeContainer}>
          <Text style={[theme.typography.h3, { color: theme.colors.text }]}>Today, anytime</Text>
          {todayAnytime.length === 0 ? (
            <EmptyState
              title="No unscheduled tasks for today"
              description="Pin tasks to Today or tap + above to add one."
            />
          ) : (
            <View style={styles.listGap}>
              {todayAnytime.map((task, idx) => renderAnytimeRow(task, idx))}
            </View>
          )}

          <Text style={[theme.typography.h3, { color: theme.colors.text, marginTop: 6 }]}>
            Upcoming & Someday
          </Text>
          {upcomingAnytime.length === 0 ? (
            <EmptyState
              title="Everything scheduled"
              description="All matching tasks are already pinned to Today."
            />
          ) : (
            <View style={styles.listGap}>
              {upcomingAnytime.map((task, idx) => renderAnytimeRow(task, idx + 2))}
            </View>
          )}
        </View>
      ) : tasksForSelectedDay.length === 0 ? (
        <EmptyState
          title="Open schedule"
          description="Tap + above to add a task or select another day."
        />
      ) : (
        <View style={styles.timelineList}>
          {conflictIds.size > 0 ? (
            <Text style={[theme.typography.caption, { color: theme.colors.danger, fontWeight: '600' }]}>
              {conflictIds.size} overlapping time block(s) detected
            </Text>
          ) : null}

          {tasksForSelectedDay.map((task, idx) => {
            const done = task.status === 'completed';
            const hasConflict = conflictIds.has(task.id);
            const isFirstPending =
              !done && tasksForSelectedDay.findIndex((t) => t.status === 'pending') === idx;
            const slotLabel = task.scheduledStart
              ? task.scheduledStart.slice(11, 16)
              : TIME_SLOTS[idx % TIME_SLOTS.length]!.label.slice(0, 5);
            const blockBg = hasConflict
              ? theme.colors.dangerBg
              : isFirstPending
                ? theme.colors.pastelSky
                : pastelCycle[idx % pastelCycle.length];
            const iconName = iconCycle[idx % iconCycle.length]!;

            return (
              <View key={task.id} style={styles.timelineRowWrap}>
                <Text style={[theme.typography.caption, styles.timeGutter, { color: theme.colors.textMuted }]}>
                  {slotLabel}
                </Text>

                <View
                  style={[
                    styles.timelineCard,
                    {
                      backgroundColor: blockBg,
                      borderColor: isFirstPending ? theme.colors.primary : 'transparent',
                      borderWidth: isFirstPending ? 1.5 : 1,
                      borderRadius: theme.radii.xl,
                    },
                  ]}
                >
                  <View style={[styles.iconCircle, { backgroundColor: theme.colors.surface }]}>
                    <Ionicons name={iconName} size={17} color={theme.colors.text} />
                  </View>

                  <Pressable
                    onPress={() => setScheduleTarget(task)}
                    style={styles.timelineBody}
                  >
                    <Text
                      numberOfLines={1}
                      style={[
                        theme.typography.label,
                        {
                          color: theme.colors.text,
                          textDecorationLine: done ? 'line-through' : 'none',
                        },
                      ]}
                    >
                      {task.title}
                    </Text>
                    <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                      {task.scheduledStart
                        ? `${task.scheduledStart.slice(11, 16)} • ${task.estimatedMinutes}m`
                        : `Tap to time-block • ${task.estimatedMinutes}m`}
                      {isFirstPending ? ' • Now' : ''}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => {
                      void toggleTask.mutateAsync(task.id);
                    }}
                    accessibilityRole="checkbox"
                    accessibilityLabel={`Complete ${task.title}`}
                    accessibilityState={{ checked: done }}
                    style={[
                      styles.checkCircle,
                      done
                        ? { backgroundColor: theme.colors.primary, borderColor: theme.colors.primary }
                        : { borderColor: theme.colors.textSecondary },
                    ]}
                  >
                    {done ? (
                      <Ionicons name="checkmark" size={14} color={theme.colors.primaryForeground} />
                    ) : null}
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      )}

      <Modal
        visible={Boolean(scheduleTarget)}
        onClose={() => setScheduleTarget(null)}
        title="Assign Time Block"
        description={`Select a time slot on ${selectedDateIso} for "${scheduleTarget?.title ?? ''}"`}
        footer={
          <View style={styles.modalFooter}>
            <Button label="Cancel" variant="outline" size="sm" onPress={() => setScheduleTarget(null)} />
            <Button
              label="Confirm Slot"
              size="sm"
              loading={updateTask.isPending}
              onPress={() => {
                void handleAssignTimeBlock();
              }}
            />
          </View>
        }
      >
        <Dropdown
          label="Time Slot"
          value={chosenSlotHour}
          onChange={setChosenSlotHour}
          options={TIME_SLOTS.map((s) => ({
            label: s.label,
            value: String(s.hour),
          }))}
        />
      </Modal>

      <Modal
        visible={reviewOpen}
        onClose={() => setReviewOpen(false)}
        title="End-of-Day Review"
        description={`Summary for ${selectedDateIso}`}
        footer={<Button label="Done" size="sm" onPress={() => setReviewOpen(false)} />}
      >
        <View style={styles.listGap}>
          <Text style={[theme.typography.label, { color: theme.colors.success }]}>
            Completed Today: {completedCount}
          </Text>
          <Text style={[theme.typography.label, { color: theme.colors.gold }]}>
            Remaining / Unfinished: {pendingSelected.length}
          </Text>
          {pendingSelected.map((task) => (
            <View
              key={task.id}
              style={[
                styles.planRow,
                {
                  borderColor: theme.colors.border,
                  backgroundColor: theme.colors.surfaceMuted,
                  borderRadius: theme.radii.md,
                  padding: theme.spacing.sm,
                },
              ]}
            >
              <Text style={[theme.typography.bodySmall, { color: theme.colors.text, flex: 1 }]}>
                {task.title}
              </Text>
              <Button
                label="Complete"
                size="sm"
                onPress={() => {
                  void toggleTask.mutateAsync(task.id);
                }}
              />
              <Button
                label="+1d"
                variant="outline"
                size="sm"
                onPress={() => {
                  void updateTask.mutateAsync({ id: task.id, input: { postponeByDays: 1 } });
                }}
              />
            </View>
          ))}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  subHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  weekRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  monthCell: {
    minWidth: 56,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
  },
  anytimeContainer: {
    gap: 12,
  },
  anytimeCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    padding: 14,
    gap: 12,
  },
  anytimeInfo: {
    flex: 1,
    gap: 2,
  },
  timelineList: {
    gap: 12,
  },
  timelineRowWrap: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  timeGutter: {
    width: 42,
    paddingTop: 18,
    fontWeight: '600',
  },
  timelineCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    gap: 12,
  },
  timelineBody: {
    flex: 1,
    gap: 2,
  },
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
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
  listGap: {
    gap: 10,
  },
  planRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    borderWidth: 1,
    gap: 10,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
});
