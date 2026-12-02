import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { PriorityChip, StatHudCard, XpProgressBar } from '@/components/gamified';
import { Button, Card, ErrorState, LoadingIndicator, Tabs } from '@/components/ui';
import {
  useInsightsQuery,
  useToggleTaskMutation,
  useUpdateTaskMutation,
} from '@/hooks/useProductivity';
import { useResponsive } from '@/hooks/useResponsive';
import { useTheme } from '@/theme/ThemeProvider';

type TrendMetric = 'tasksCompleted' | 'focusMinutes' | 'habitsCompleted';

export function InsightsView() {
  const theme = useTheme();
  const { isMobile } = useResponsive();
  const [metric, setMetric] = useState<TrendMetric>('tasksCompleted');

  const insightsQuery = useInsightsQuery();
  const toggleTask = useToggleTaskMutation();
  const updateTask = useUpdateTaskMutation();

  if (insightsQuery.isLoading) {
    return <LoadingIndicator label="Loading insights..." />;
  }

  if (insightsQuery.isError || !insightsQuery.data) {
    return (
      <ErrorState
        message={insightsQuery.error?.message ?? 'Unable to load analytics'}
        onRetry={() => insightsQuery.refetch()}
      />
    );
  }

  const data = insightsQuery.data;
  const maxTrendValue = Math.max(
    1,
    ...data.weeklyTrend.map((point) => point[metric]),
  );

  return (
    <View style={styles.container}>
      <XpProgressBar progress={data.progress} />

      <View style={styles.grid}>
        <StatHudCard
          label="Score"
          value={`${data.productivityScore}%`}
          subtitle="Today's score"
          icon="pulse"
          accent="primary"
          style={isMobile ? styles.cardMobile : styles.cardItem}
        />
        <StatHudCard
          label="Tasks"
          value={`${data.taskCompletionRate}%`}
          subtitle={`${data.tasksCompletedTotal} done • ${data.tasksOverdue} late`}
          icon="checkmark-circle"
          accent="success"
          style={isMobile ? styles.cardMobile : styles.cardItem}
        />
        <StatHudCard
          label="Focus"
          value={`${data.weeklyFocusMinutes}m`}
          subtitle={`${data.completedFocusSessions} runs • ${data.totalDistractions} skips`}
          icon="timer"
          accent="cyan"
          style={isMobile ? styles.cardMobile : styles.cardItem}
        />
        <StatHudCard
          label="Habits"
          value={`${data.habitConsistencyRate}%`}
          subtitle={`Goals avg ${data.goalCompletionRate}%`}
          icon="flame"
          accent="gold"
          style={isMobile ? styles.cardMobile : styles.cardItem}
        />
      </View>

      <Card title="7-Day Activity" subtitle="Tasks, focus minutes, and habits">
        <View style={styles.chartWrap}>
          <Tabs<TrendMetric>
            activeKey={metric}
            onChange={setMetric}
            items={[
              { key: 'tasksCompleted', label: 'Tasks' },
              { key: 'focusMinutes', label: 'Focus (m)' },
              { key: 'habitsCompleted', label: 'Habits' },
            ]}
          />

          <View style={styles.barsRow}>
            {data.weeklyTrend.map((pt) => {
              const val = pt[metric];
              const heightPct = Math.max(8, Math.round((val / maxTrendValue) * 100));
              const barColor =
                metric === 'focusMinutes'
                  ? theme.colors.cyan
                  : metric === 'habitsCompleted'
                    ? theme.colors.gold
                    : theme.colors.primary;

              return (
                <View key={pt.date} style={styles.barCol}>
                  <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                    {val}
                  </Text>
                  <View style={[styles.barTrack, { backgroundColor: theme.colors.surfaceMuted }]}>
                    <View
                      style={[
                        styles.barFill,
                        {
                          height: `${heightPct}%`,
                          backgroundColor: barColor,
                        },
                      ]}
                    />
                  </View>
                  <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                    {pt.label}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>
      </Card>

      {data.procrastinatedTasks.length > 0 ? (
        <Card
          title="Needs Attention"
          subtitle="Overdue or postponed tasks ready to break down"
        >
          <View style={styles.listGap}>
            {data.procrastinatedTasks.map((task) => (
              <View
                key={task.id}
                style={[
                  styles.stalledRow,
                  {
                    backgroundColor: theme.colors.pastelPeach,
                    borderRadius: theme.radii.md,
                    padding: theme.spacing.md,
                  },
                ]}
              >
                <View style={{ flex: 1, minWidth: 160 }}>
                  <Text style={[theme.typography.label, { color: theme.colors.text }]}>
                    {task.title}
                  </Text>
                  <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
                    Postponed {task.postponeCount}x
                    {task.dueDate ? ` • Due ${new Date(task.dueDate).toLocaleDateString()}` : ''}
                  </Text>
                </View>
                <PriorityChip priority={task.priority} />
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
        </Card>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 18,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  cardMobile: {
    width: '47%',
    flexGrow: 1,
  },
  cardItem: {
    flex: 1,
  },
  chartWrap: {
    gap: 16,
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 170,
    gap: 8,
    paddingTop: 10,
  },
  barCol: {
    flex: 1,
    alignItems: 'center',
    height: '100%',
    justifyContent: 'flex-end',
    gap: 6,
  },
  barTrack: {
    width: '68%',
    maxWidth: 36,
    flex: 1,
    borderRadius: 8,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  barFill: {
    width: '100%',
    borderRadius: 8,
  },
  listGap: {
    gap: 10,
  },
  stalledRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 10,
  },
});
