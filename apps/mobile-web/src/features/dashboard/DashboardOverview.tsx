import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { TASK_XP_BY_PRIORITY } from '@app/shared';
import {
  PriorityChip,
  QuestRow,
  StreakBadge,
} from '@/components/gamified';
import { Button, Card, EmptyState, ErrorState, LoadingIndicator } from '@/components/ui';
import {
  useOverviewQuery,
  useToggleHabitMutation,
  useToggleTaskMutation,
} from '@/hooks/useProductivity';
import { useResponsive } from '@/hooks/useResponsive';
import { useToast } from '@/hooks/useToast';
import { useAuthStore } from '@/stores/authStore';
import { useUiStore } from '@/stores/uiStore';
import { useTheme } from '@/theme/ThemeProvider';
import { minTouchTarget } from '@/theme/tokens';
import { getInitials } from '@/utils/format';

function buildCurrentWeekDays(todayIso: string): {
  iso: string;
  weekday: string;
  dayNum: number;
  isPastOrToday: boolean;
}[] {
  const base = new Date(`${todayIso}T00:00:00Z`);
  const dayOfWeek = base.getUTCDay(); // 0=Sun..6=Sat
  const offsetToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(base);
  monday.setUTCDate(base.getUTCDate() + offsetToMonday);

  const out: { iso: string; weekday: string; dayNum: number; isPastOrToday: boolean }[] = [];
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(monday);
    d.setUTCDate(monday.getUTCDate() + i);
    const iso = d.toISOString().slice(0, 10);
    out.push({
      iso,
      weekday: d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }),
      dayNum: d.getUTCDate(),
      isPastOrToday: iso <= todayIso,
    });
  }
  return out;
}

export function DashboardOverview() {
  const theme = useTheme();
  const router = useRouter();
  const { isDesktop } = useResponsive();
  const { showToast } = useToast();
  const user = useAuthStore((s) => s.user);
  const setQuickCaptureOpen = useUiStore((s) => s.setQuickCaptureOpen);

  const [selectedDayIso, setSelectedDayIso] = useState<string | null>(null);
  const overviewQuery = useOverviewQuery();
  const toggleTask = useToggleTaskMutation();
  const toggleHabit = useToggleHabitMutation();

  const handleToggleTask = async (taskId: string) => {
    try {
      const res = await toggleTask.mutateAsync(taskId);
      if (res.xpEarned > 0) {
        showToast({
          title: `+${res.xpEarned} XP Earned`,
          description: `Level ${res.progress.level} • ${res.progress.rankTitle}`,
          variant: 'success',
        });
      }
    } catch (err) {
      showToast({
        title: 'Task update failed',
        description: err instanceof Error ? err.message : 'Unable to update task',
        variant: 'error',
      });
    }
  };

  const handleToggleHabit = async (habitId: string) => {
    try {
      const res = await toggleHabit.mutateAsync({ id: habitId });
      if (res.xpEarned > 0) {
        showToast({
          title: `Habit Checked In (+${res.xpEarned} XP)`,
          description: `${res.habit.currentStreak}d streak active`,
          variant: 'success',
        });
      }
    } catch (err) {
      showToast({
        title: 'Habit update failed',
        description: err instanceof Error ? err.message : 'Unable to toggle habit',
        variant: 'error',
      });
    }
  };

  const todayDateStr = overviewQuery.data?.todayDate;
  const weekDays = useMemo(
    () => (todayDateStr ? buildCurrentWeekDays(todayDateStr) : []),
    [todayDateStr],
  );

  if (overviewQuery.isLoading) {
    return <LoadingIndicator label="Syncing Dayflow..." />;
  }

  if (overviewQuery.isError || !overviewQuery.data) {
    return (
      <ErrorState
        title="Unable to load overview"
        message={overviewQuery.error?.message ?? 'Check connection and retry'}
        onRetry={() => overviewQuery.refetch()}
      />
    );
  }

  const data = overviewQuery.data;
  const activeDay = selectedDayIso ?? data.todayDate;
  const firstName = user?.name?.trim().split(/\s+/)[0] || 'Friend';
  const initials = getInitials(user?.name ?? 'User');
  const formattedToday = new Date(`${data.todayDate}T00:00:00Z`).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });

  const pendingToday = data.todayTasks.filter((t) => t.status === 'pending');
  const heroTask = pendingToday[0] ?? data.upcomingDeadlines[0] ?? null;

  const totalSteps = heroTask?.subtasks.length
    ? heroTask.subtasks.length
    : Math.max(1, data.totalTasksToday);
  const doneSteps = heroTask?.subtasks.length
    ? heroTask.subtasks.filter((s) => s.isCompleted).length
    : data.completedTasksToday;
  const filledBars = Math.min(4, Math.max(doneSteps > 0 ? 1 : 0, Math.round((doneSteps / totalSteps) * 4)));

  const xpBarsFilled = Math.min(5, Math.max(1, Math.round((data.progress.progressPct / 100) * 5)));

  const pastelCycle = [
    theme.colors.pastelLavender,
    theme.colors.pastelPeach,
    theme.colors.pastelSage,
    theme.colors.pastelSky,
  ];
  const iconCycle: (keyof typeof Ionicons.glyphMap)[] = [
    'laptop-outline',
    'sparkles-outline',
    'book-outline',
    'call-outline',
  ];

  const headlineText =
    pendingToday.length === 0
      ? 'All tasks clear.\nTime to recharge.'
      : `${pendingToday.length} ${pendingToday.length === 1 ? 'task' : 'tasks'} left.\nLet's tackle one.`;

  return (
    <View style={styles.container}>
      {/* Greeting Strip matching tactile reference */}
      <View style={styles.greetingRow}>
        <View style={styles.greetingLeft}>
          <View style={[styles.avatar, { backgroundColor: theme.colors.pastelLavender }]}>
            <Text style={[theme.typography.label, { color: theme.colors.text }]}>{initials}</Text>
          </View>
          <View>
            <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
              {formattedToday}
            </Text>
            <Text style={[theme.typography.h3, { color: theme.colors.text }]}>
              Hello, {firstName}
            </Text>
          </View>
        </View>

        <StreakBadge streak={data.progress.currentStreak} />
      </View>

      {/* Expressive Editorial Headline */}
      <Text style={[styles.editorialHeadline, { color: theme.colors.text }]}>{headlineText}</Text>

      {/* 7-Day Minimal Calendar Strip */}
      <View style={styles.weekStrip}>
        {weekDays.map((day) => {
          const isSelected = day.iso === activeDay;
          const isToday = day.iso === data.todayDate;
          return (
            <Pressable
              key={day.iso}
              onPress={() => setSelectedDayIso(day.iso)}
              accessibilityRole="button"
              accessibilityLabel={`${day.weekday} ${day.dayNum}`}
              accessibilityState={{ selected: isSelected }}
              style={[
                styles.dayCol,
                isSelected
                  ? [
                      styles.dayColSelected,
                      { backgroundColor: theme.colors.primary },
                      theme.elevation('md'),
                    ]
                  : null,
              ]}
            >
              <Text
                style={[
                  theme.typography.caption,
                  {
                    color: isSelected ? theme.colors.primaryForeground : theme.colors.textMuted,
                    fontSize: 11,
                  },
                ]}
              >
                {day.weekday}
              </Text>
              <View
                style={[
                  styles.dayNumCircle,
                  !isSelected && isToday
                    ? { borderColor: theme.colors.primary, borderWidth: 1.5 }
                    : !isSelected && day.isPastOrToday
                      ? { borderColor: theme.colors.borderStrong, borderWidth: 1 }
                      : null,
                ]}
              >
                <Text
                  style={[
                    theme.typography.label,
                    {
                      color: isSelected ? theme.colors.primaryForeground : theme.colors.text,
                      fontWeight: isSelected || isToday ? '700' : '500',
                    },
                  ]}
                >
                  {day.dayNum}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      {/* Featured Sky-Blue Current Focus Hero Card */}
      <View
        style={[
          styles.heroCard,
          {
            backgroundColor: theme.colors.pastelSky,
            borderRadius: theme.radii.xl,
          },
          theme.elevation('sm'),
        ]}
      >
        <View style={styles.heroTopRow}>
          <View style={styles.heroCurrentCluster}>
            <View style={[styles.heroIconCircle, { backgroundColor: theme.colors.surface }]}>
              <Ionicons name="laptop-outline" size={16} color={theme.colors.cyan} />
            </View>
            <View>
              <Text style={[theme.typography.label, { color: theme.colors.text }]}>
                {heroTask ? 'Current' : 'Focus Sprint'}
              </Text>
              <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                {heroTask?.scheduledStart
                  ? `${heroTask.scheduledStart.slice(11, 16)} • ${heroTask.category}`
                  : heroTask
                    ? `${heroTask.category} • Pinned today`
                    : '25m Deep Work session'}
              </Text>
            </View>
          </View>

          <View style={[styles.timePill, { backgroundColor: theme.colors.surface }]}>
            <Ionicons name="timer-outline" size={13} color={theme.colors.text} />
            <Text style={[theme.typography.caption, { color: theme.colors.text, fontWeight: '600' }]}>
              {heroTask ? `${heroTask.estimatedMinutes} min` : '25 min'}
            </Text>
          </View>
        </View>

        <Text numberOfLines={2} style={[styles.heroTaskTitle, { color: theme.colors.text }]}>
          {heroTask ? heroTask.title : 'Start a focused 25-minute sprint'}
        </Text>

        {/* Segmented Step Bar */}
        <View style={styles.segmentedWrap}>
          <View style={styles.segmentedBars}>
            {[0, 1, 2, 3].map((idx) => (
              <View
                key={idx}
                style={[
                  styles.segmentBar,
                  {
                    backgroundColor:
                      idx < filledBars ? theme.colors.primary : 'rgba(24, 24, 27, 0.16)',
                  },
                ]}
              />
            ))}
          </View>
          <View style={styles.segmentLabels}>
            <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
              {doneSteps} of {totalSteps} {heroTask?.subtasks.length ? 'steps' : 'tasks today'}
            </Text>
            {heroTask ? (
              <Text style={[theme.typography.caption, { color: theme.colors.text, fontWeight: '600' }]}>
                +{TASK_XP_BY_PRIORITY[heroTask.priority]} XP
              </Text>
            ) : null}
          </View>
        </View>

        {/* Primary "Begin focus" Obsidian Pill + Sparkle Quick Capture */}
        <View style={styles.heroActions}>
          <View style={{ flex: 1 }}>
            <Button
              label="Begin focus"
              fullWidth
              leftIcon={
                <Ionicons name="play" size={16} color={theme.colors.primaryForeground} />
              }
              onPress={() => router.push('/(dashboard)/focus')}
            />
          </View>

          <Pressable
            onPress={() => setQuickCaptureOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Quick add task or note"
            style={({ pressed }) => [
              styles.sparkleCircleBtn,
              {
                backgroundColor: pressed ? theme.colors.surfaceMuted : theme.colors.surface,
              },
              theme.elevation('sm'),
            ]}
          >
            <Ionicons name="sparkles-outline" size={20} color={theme.colors.text} />
          </Pressable>
        </View>
      </View>

      {/* Pastel Bento Pair: Rank/XP (Lavender) + Completed (Peach) */}
      <View style={styles.bentoRow}>
        <Pressable
          onPress={() => router.push('/(dashboard)/insights')}
          style={[
            styles.bentoCard,
            { backgroundColor: theme.colors.pastelLavender, borderRadius: theme.radii.xl },
          ]}
        >
          <View style={styles.bentoTop}>
            <View style={[styles.bentoIcon, { backgroundColor: theme.colors.surface }]}>
              <Ionicons name="flash-outline" size={16} color={theme.colors.text} />
            </View>
            <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, flex: 1 }]}>
              Level {data.progress.level}
            </Text>
            <View style={styles.signalBars}>
              {[1, 2, 3, 4, 5].map((bar) => (
                <View
                  key={bar}
                  style={[
                    styles.signalBar,
                    {
                      height: 5 + bar * 2.5,
                      backgroundColor:
                        bar <= xpBarsFilled ? theme.colors.primary : 'rgba(24, 24, 27, 0.18)',
                    },
                  ]}
                />
              ))}
            </View>
          </View>
          <View style={styles.bentoBottom}>
            <View style={{ flex: 1 }}>
              <Text style={[theme.typography.h3, { color: theme.colors.text, fontSize: 15 }]}>
                {data.progress.rankTitle}
              </Text>
              <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                {data.progress.xp} XP • {data.progress.progressPct}% to Lv {data.progress.level + 1}
              </Text>
            </View>
          </View>
        </Pressable>

        <Pressable
          onPress={() => router.push('/(dashboard)/tasks')}
          style={[
            styles.bentoCard,
            { backgroundColor: theme.colors.pastelPeach, borderRadius: theme.radii.xl },
          ]}
        >
          <View style={styles.bentoTop}>
            <View style={[styles.bentoIcon, { backgroundColor: theme.colors.surface }]}>
              <Ionicons name="checkmark" size={16} color={theme.colors.gold} />
            </View>
            <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
              Completed
            </Text>
          </View>
          <View style={styles.bentoBottom}>
            <View style={{ flex: 1 }}>
              <Text style={[theme.typography.h2, { color: theme.colors.text }]}>
                {data.completedTasksToday} of {data.totalTasksToday}
              </Text>
              <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                Score {data.productivityScore}%
              </Text>
            </View>
            <View
              style={[
                styles.ringBadge,
                {
                  borderColor:
                    data.completedTasksToday > 0 ? theme.colors.gold : 'rgba(24,24,27,0.16)',
                },
              ]}
            >
              <Text style={[theme.typography.caption, { color: theme.colors.gold, fontWeight: '700' }]}>
                {data.focusMinutesToday}m
              </Text>
            </View>
          </View>
        </Pressable>
      </View>

      {/* Main Two-Column / Stacked Content */}
      <View style={[styles.mainColumns, !isDesktop && styles.mainColumnsStacked]}>
        <View style={isDesktop ? styles.primaryCol : styles.stackedCol}>
          <View style={styles.sectionHeader}>
            <Text style={[theme.typography.h3, { color: theme.colors.text }]}>Coming up</Text>
            <Pressable onPress={() => router.push('/(dashboard)/tasks')}>
              <Text style={[theme.typography.label, { color: theme.colors.textMuted }]}>
                View all
              </Text>
            </Pressable>
          </View>

          {data.todayTasks.length === 0 ? (
            <EmptyState
              title="No tasks pinned to today"
              description="Tap + above to add a task and earn XP."
              actionLabel="Add Task"
              onAction={() => setQuickCaptureOpen(true)}
            />
          ) : (
            <View style={styles.listGap}>
              {data.todayTasks.map((task, idx) => {
                const done = task.status === 'completed';
                const badgeBg = pastelCycle[idx % pastelCycle.length];
                const iconName = iconCycle[idx % iconCycle.length]!;
                return (
                  <Pressable
                    key={task.id}
                    onPress={() => {
                      void handleToggleTask(task.id);
                    }}
                    accessibilityRole="checkbox"
                    accessibilityLabel={task.title}
                    accessibilityState={{ checked: done }}
                    style={({ pressed }) => [
                      styles.cleanItemCard,
                      {
                        backgroundColor: pressed ? theme.colors.surfaceMuted : theme.colors.surface,
                        borderColor: theme.colors.border,
                        borderRadius: theme.radii.xl,
                      },
                      theme.elevation('sm'),
                    ]}
                  >
                    <View style={[styles.pastelCircle, { backgroundColor: badgeBg }]}>
                      <Ionicons name={iconName} size={18} color={theme.colors.text} />
                    </View>

                    <View style={styles.itemContent}>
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
                        {task.estimatedMinutes} min • {task.category}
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
              })}
            </View>
          )}

          {data.upcomingDeadlines.length > 0 || data.atRiskTasks.length > 0 ? (
            <Card
              title="Upcoming Deadlines"
              headerRight={
                <Button
                  label="Planner"
                  variant="ghost"
                  size="sm"
                  onPress={() => router.push('/(dashboard)/planner')}
                />
              }
            >
              <View style={styles.listGap}>
                {(data.atRiskTasks.length > 0 ? data.atRiskTasks : data.upcomingDeadlines).map(
                  (task) => (
                    <View
                      key={task.id}
                      style={[
                        styles.deadlineRow,
                        {
                          backgroundColor:
                            task.postponeCount >= 2
                              ? theme.colors.dangerBg
                              : theme.colors.surfaceMuted,
                          borderRadius: theme.radii.md,
                          padding: theme.spacing.md,
                        },
                      ]}
                    >
                      <View style={styles.itemContent}>
                        <Text style={[theme.typography.label, { color: theme.colors.text }]}>
                          {task.title}
                        </Text>
                        <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                          {task.dueDate
                            ? `Due ${new Date(task.dueDate).toLocaleDateString()}`
                            : 'No due date'}
                          {task.postponeCount >= 2
                            ? ` • Postponed ${task.postponeCount}x`
                            : ''}
                        </Text>
                      </View>
                      <PriorityChip priority={task.priority} />
                    </View>
                  ),
                )}
              </View>
            </Card>
          ) : null}
        </View>

        <View style={isDesktop ? styles.secondaryCol : styles.stackedCol}>
          <Card title="Daily Quests">
            <View style={styles.listGap}>
              {data.dailyQuests.map((quest) => (
                <QuestRow key={quest.id} quest={quest} />
              ))}
            </View>
          </Card>

          {data.habitsToday.length > 0 ? (
            <Card
              title="Habit Check-ins"
              headerRight={
                <Button
                  label="Manage"
                  variant="ghost"
                  size="sm"
                  onPress={() => router.push('/(dashboard)/habits')}
                />
              }
            >
              <View style={styles.listGap}>
                {data.habitsToday.slice(0, 5).map((habit) => (
                  <Pressable
                    key={habit.id}
                    onPress={() => {
                      void handleToggleHabit(habit.id);
                    }}
                    accessibilityRole="checkbox"
                    accessibilityLabel={habit.title}
                    accessibilityState={{ checked: habit.completedToday }}
                    style={[
                      styles.habitRow,
                      {
                        minHeight: minTouchTarget,
                        borderRadius: theme.radii.md,
                        backgroundColor: habit.completedToday
                          ? theme.colors.pastelSage
                          : theme.colors.surfaceMuted,
                        padding: theme.spacing.md,
                      },
                    ]}
                  >
                    <Ionicons
                      name={habit.completedToday ? 'checkmark-circle' : 'ellipse-outline'}
                      size={20}
                      color={habit.completedToday ? theme.colors.primary : theme.colors.textMuted}
                    />
                    <Text
                      numberOfLines={1}
                      style={[theme.typography.label, { color: theme.colors.text, flex: 1 }]}
                    >
                      {habit.title}
                    </Text>
                    <StreakBadge streak={habit.currentStreak} label="" />
                  </Pressable>
                ))}
              </View>
            </Card>
          ) : null}

          {data.goalsSummary.length > 0 ? (
            <Card
              title="Active Goals"
              headerRight={
                <Button
                  label="Goals"
                  variant="ghost"
                  size="sm"
                  onPress={() => router.push('/(dashboard)/goals')}
                />
              }
            >
              <View style={styles.listGap}>
                {data.goalsSummary.map((goal) => (
                  <View key={goal.id} style={styles.goalMini}>
                    <View style={styles.goalHeader}>
                      <Text
                        numberOfLines={1}
                        style={[theme.typography.label, { color: theme.colors.text, flex: 1 }]}
                      >
                        {goal.title}
                      </Text>
                      <Text style={[theme.typography.caption, { color: theme.colors.text }]}>
                        {goal.progressPct}%
                      </Text>
                    </View>
                    <View style={[styles.goalTrack, { backgroundColor: theme.colors.secondary }]}>
                      <View
                        style={[
                          styles.goalFill,
                          {
                            width: `${goal.progressPct}%`,
                            backgroundColor: theme.colors.primary,
                          },
                        ]}
                      />
                    </View>
                  </View>
                ))}
              </View>
            </Card>
          ) : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 18,
  },
  greetingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  greetingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editorialHeadline: {
    fontSize: 28,
    lineHeight: 33,
    fontWeight: '600',
    letterSpacing: -0.6,
  },
  weekStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
    paddingVertical: 2,
  },
  dayCol: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 999,
    gap: 6,
  },
  dayColSelected: {
    paddingVertical: 10,
  },
  dayNumCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    padding: 18,
    gap: 14,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  heroCurrentCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  heroIconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  timePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  heroTaskTitle: {
    fontSize: 21,
    lineHeight: 27,
    fontWeight: '600',
    letterSpacing: -0.4,
  },
  segmentedWrap: {
    gap: 6,
  },
  segmentedBars: {
    flexDirection: 'row',
    gap: 5,
  },
  segmentBar: {
    flex: 1,
    height: 4,
    borderRadius: 999,
  },
  segmentLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  heroActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  sparkleCircleBtn: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bentoRow: {
    flexDirection: 'row',
    gap: 12,
  },
  bentoCard: {
    flex: 1,
    padding: 14,
    gap: 12,
  },
  bentoTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bentoIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bentoBottom: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 8,
  },
  signalBars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
  },
  signalBar: {
    width: 4,
    borderRadius: 2,
  },
  ringBadge: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mainColumns: {
    flexDirection: 'row',
    gap: 18,
    alignItems: 'flex-start',
  },
  mainColumnsStacked: {
    flexDirection: 'column',
  },
  primaryCol: {
    flex: 1.25,
    gap: 16,
  },
  secondaryCol: {
    flex: 1,
    gap: 16,
  },
  stackedCol: {
    width: '100%',
    gap: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
  },
  listGap: {
    gap: 10,
  },
  cleanItemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    padding: 14,
    gap: 12,
    minHeight: 64,
  },
  pastelCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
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
  deadlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  habitRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  itemContent: {
    flex: 1,
    gap: 2,
  },
  goalMini: {
    gap: 6,
  },
  goalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  goalTrack: {
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  goalFill: {
    height: '100%',
    borderRadius: 999,
  },
});
