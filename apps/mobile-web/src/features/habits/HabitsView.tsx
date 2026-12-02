import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { HabitFrequency, HabitItem } from '@app/shared';
import { StreakBadge } from '@/components/gamified';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Input,
  LoadingIndicator,
  Modal,
  RadioGroup,
} from '@/components/ui';
import {
  useCreateHabitMutation,
  useDeleteHabitMutation,
  useHabitsQuery,
  useToggleHabitMutation,
} from '@/hooks/useProductivity';
import { useToast } from '@/hooks/useToast';
import { useTheme } from '@/theme/ThemeProvider';
import { minTouchTarget } from '@/theme/tokens';

function getLastSevenIsoDays(): { iso: string; label: string }[] {
  const out: { iso: string; label: string }[] = [];
  const base = new Date();
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(base);
    d.setUTCDate(base.getUTCDate() - i);
    out.push({
      iso: d.toISOString().slice(0, 10),
      label: d.toLocaleDateString('en-US', { weekday: 'narrow', timeZone: 'UTC' }),
    });
  }
  return out;
}

export function HabitsView() {
  const theme = useTheme();
  const { showToast } = useToast();
  const weekDays = useMemo(() => getLastSevenIsoDays(), []);

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Wellness');
  const [frequency, setFrequency] = useState<HabitFrequency>('daily');
  const [reminderTime, setReminderTime] = useState('09:00');
  const [deleteTarget, setDeleteTarget] = useState<HabitItem | null>(null);

  const habitsQuery = useHabitsQuery();
  const createHabit = useCreateHabitMutation();
  const toggleHabit = useToggleHabitMutation();
  const deleteHabit = useDeleteHabitMutation();

  const handleCreate = async () => {
    if (!title.trim()) return;
    try {
      await createHabit.mutateAsync({
        title: title.trim(),
        category: category.trim() || 'Wellness',
        frequency,
        targetPerPeriod: 1,
        reminderTime: reminderTime.trim() || null,
      });
      showToast({
        title: 'Habit initialized',
        description: 'Check in daily to build your streak (+20 XP).',
        variant: 'success',
      });
      setTitle('');
      setCreateOpen(false);
    } catch (err) {
      showToast({
        title: 'Failed to create habit',
        description: err instanceof Error ? err.message : 'Unable to save habit',
        variant: 'error',
      });
    }
  };

  const handleToggleDay = async (habit: HabitItem, dateIso?: string) => {
    try {
      const res = await toggleHabit.mutateAsync({ id: habit.id, date: dateIso });
      if (res.xpEarned > 0) {
        showToast({
          title: `+${res.xpEarned} XP Habit Streak`,
          description: `${res.habit.currentStreak}d active streak`,
          variant: 'success',
        });
      }
    } catch (err) {
      showToast({
        title: 'Update failed',
        description: err instanceof Error ? err.message : 'Unable to update habit',
        variant: 'error',
      });
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Text style={[theme.typography.h3, { color: theme.colors.text }]}>Daily Routines</Text>
        <Button
          label="New Habit"
          size="sm"
          leftIcon={<Ionicons name="add" size={16} color={theme.colors.primaryForeground} />}
          onPress={() => setCreateOpen(true)}
        />
      </View>

      {habitsQuery.isLoading ? (
        <LoadingIndicator label="Loading habits..." />
      ) : habitsQuery.isError ? (
        <ErrorState message={habitsQuery.error.message} onRetry={() => habitsQuery.refetch()} />
      ) : !habitsQuery.data || habitsQuery.data.length === 0 ? (
        <EmptyState
          title="No habits yet"
          description="Tap New Habit above to start a daily routine."
        />
      ) : (
        <View style={styles.list}>
          {habitsQuery.data.map((habit) => (
            <Card key={habit.id} padding="md">
              <View style={styles.habitTop}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[theme.typography.h3, { color: theme.colors.text }]}>
                    {habit.title}
                  </Text>
                  <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                    {habit.category} • {habit.consistencyPct}% consistency
                  </Text>
                </View>

                <StreakBadge streak={habit.currentStreak} />
              </View>

              <View style={styles.weekGrid}>
                {weekDays.map((day) => {
                  const done = habit.recentDates.includes(day.iso);
                  return (
                    <Pressable
                      key={day.iso}
                      onPress={() => {
                        void handleToggleDay(habit, day.iso);
                      }}
                      accessibilityRole="checkbox"
                      accessibilityLabel={`${habit.title} on ${day.iso}`}
                      accessibilityState={{ checked: done }}
                      style={styles.dayCol}
                    >
                      <Text
                        style={[
                          theme.typography.caption,
                          { color: done ? theme.colors.text : theme.colors.textMuted, fontSize: 11 },
                        ]}
                      >
                        {day.label}
                      </Text>
                      <View
                        style={[
                          styles.dayDot,
                          {
                            backgroundColor: done ? theme.colors.primary : theme.colors.surfaceMuted,
                          },
                        ]}
                      >
                        {done ? (
                          <Ionicons name="checkmark" size={14} color={theme.colors.primaryForeground} />
                        ) : null}
                      </View>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.habitFooter}>
                <Button
                  label={habit.completedToday ? 'Done Today' : 'Check in (+20 XP)'}
                  variant={habit.completedToday ? 'secondary' : 'primary'}
                  size="sm"
                  onPress={() => {
                    void handleToggleDay(habit);
                  }}
                />
                <Pressable
                  onPress={() => setDeleteTarget(habit)}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete ${habit.title}`}
                  style={styles.iconBtn}
                >
                  <Ionicons name="trash-outline" size={18} color={theme.colors.textMuted} />
                </Pressable>
              </View>
            </Card>
          ))}
        </View>
      )}

      <Modal
        visible={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Habit"
        footer={
          <View style={styles.modalFooter}>
            <Button label="Cancel" variant="outline" size="sm" onPress={() => setCreateOpen(false)} />
            <Button
              label="Save Habit"
              size="sm"
              loading={createHabit.isPending}
              disabled={!title.trim()}
              onPress={() => {
                void handleCreate();
              }}
            />
          </View>
        }
      >
        <View style={styles.modalStack}>
          <Input
            label="Habit name"
            placeholder="e.g. 30m Deep Work before noon"
            value={title}
            onChangeText={setTitle}
          />
          <Input label="Category" value={category} onChangeText={setCategory} />
          <RadioGroup<HabitFrequency>
            label="Frequency"
            direction="horizontal"
            value={frequency}
            onChange={setFrequency}
            options={[
              { value: 'daily', label: 'Daily' },
              { value: 'weekly', label: 'Weekly' },
            ]}
          />
          <Input
            label="Reminder time (24h HH:MM)"
            placeholder="09:00"
            value={reminderTime}
            onChangeText={setReminderTime}
          />
        </View>
      </Modal>

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title="Delete habit?"
        message={`Remove "${deleteTarget?.title ?? ''}" and its streak history?`}
        confirmLabel="Delete"
        destructive
        loading={deleteHabit.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteHabit.mutateAsync(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  list: {
    gap: 12,
  },
  habitTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  weekGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
    marginTop: 14,
  },
  dayCol: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
  },
  dayDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBtn: {
    width: minTouchTarget,
    height: minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  habitFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
  },
  modalStack: {
    gap: 14,
  },
  modalFooter: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
});
