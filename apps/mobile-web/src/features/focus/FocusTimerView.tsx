import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { FocusMode } from '@app/shared';
import { StatHudCard } from '@/components/gamified';
import { Button, Card, Dropdown, ErrorState, Input, LoadingIndicator, Tabs } from '@/components/ui';
import {
  useCompleteFocusMutation,
  useFocusQuery,
  useStartFocusMutation,
  useTasksQuery,
} from '@/hooks/useProductivity';
import { useToast } from '@/hooks/useToast';
import { useTheme } from '@/theme/ThemeProvider';

const MODE_MINUTES: Record<FocusMode, number> = {
  focus: 25,
  short_break: 5,
  long_break: 15,
};

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function FocusTimerView() {
  const theme = useTheme();
  const { showToast } = useToast();

  const [mode, setMode] = useState<FocusMode>('focus');
  const [customMinutes, setCustomMinutes] = useState('25');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [linkedTaskId, setLinkedTaskId] = useState<string | null>(null);
  const [distractions, setDistractions] = useState(0);

  const focusQuery = useFocusQuery();
  const tasksQuery = useTasksQuery({ status: 'pending', page: 1, limit: 25 });
  const startFocus = useStartFocusMutation();
  const completeFocus = useCompleteFocusMutation();

  const plannedMinutes = Math.max(1, Number(customMinutes) || MODE_MINUTES[mode]);
  const totalSeconds = plannedMinutes * 60;
  const elapsedMinutes = Math.max(1, Math.round((totalSeconds - secondsLeft) / 60));
  const pct = Math.min(100, Math.round(((totalSeconds - secondsLeft) / Math.max(1, totalSeconds)) * 100));

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running]);

  const handleModeChange = (nextMode: FocusMode) => {
    if (running || activeSessionId) return;
    setMode(nextMode);
    const mins = MODE_MINUTES[nextMode];
    setCustomMinutes(String(mins));
    setSecondsLeft(mins * 60);
  };

  const handleStart = async () => {
    if (!activeSessionId) {
      try {
        const session = await startFocus.mutateAsync({
          mode,
          plannedMinutes,
          taskId: linkedTaskId,
        });
        setActiveSessionId(session.id);
        setSecondsLeft(plannedMinutes * 60);
        setDistractions(0);
      } catch (err) {
        showToast({
          title: 'Could not start session',
          description: err instanceof Error ? err.message : 'Unable to start focus timer',
          variant: 'error',
        });
        return;
      }
    }
    setRunning(true);
  };

  const handleFinish = async (status: 'completed' | 'abandoned') => {
    setRunning(false);
    if (!activeSessionId) {
      setSecondsLeft(plannedMinutes * 60);
      return;
    }

    try {
      const res = await completeFocus.mutateAsync({
        sessionId: activeSessionId,
        input: {
          actualMinutes: status === 'completed' ? Math.max(1, elapsedMinutes) : elapsedMinutes,
          distractionsCount: distractions,
          status,
        },
      });
      if (res.xpEarned > 0) {
        showToast({
          title: `Focus Sprint Cleared (+${res.xpEarned} XP)`,
          description: `Level ${res.progress.level} • ${distractions} distraction(s) logged`,
          variant: 'success',
        });
      } else {
        showToast({
          title: 'Session ended',
          variant: 'info',
        });
      }
    } catch (err) {
      showToast({
        title: 'Save failed',
        description: err instanceof Error ? err.message : 'Could not save session',
        variant: 'error',
      });
    } finally {
      setActiveSessionId(null);
      setDistractions(0);
      setSecondsLeft(plannedMinutes * 60);
    }
  };

  const taskOptions = [
    { label: 'Unlinked Deep Work', value: '' },
    ...(tasksQuery.data?.items ?? []).map((t) => ({ label: t.title, value: t.id })),
  ];

  return (
    <View style={styles.container}>
      <Tabs<FocusMode>
        activeKey={mode}
        onChange={handleModeChange}
        items={[
          { key: 'focus', label: 'Focus 25m' },
          { key: 'short_break', label: 'Break 5m' },
          { key: 'long_break', label: 'Rest 15m' },
        ]}
      />

      <View
        style={[
          styles.timerPanel,
          {
            backgroundColor:
              mode === 'focus' ? theme.colors.pastelSky : theme.colors.pastelSage,
            borderColor: running ? theme.colors.primary : 'transparent',
            borderRadius: theme.radii.xl,
            padding: theme.spacing.xl,
          },
          theme.elevation('sm'),
        ]}
      >
        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary, fontWeight: '600' }]}>
          {mode === 'focus' ? 'DEEP FOCUS' : 'RECOVERY BREAK'} • {pct}%
        </Text>
        <Text
          style={[
            styles.clockText,
            {
              color: theme.colors.text,
            },
          ]}
        >
          {formatClock(secondsLeft)}
        </Text>

        <View style={[styles.progressTrack, { backgroundColor: theme.colors.surface }]}>
          <View
            style={[
              styles.progressFill,
              {
                width: `${pct}%`,
                backgroundColor: theme.colors.primary,
              },
            ]}
          />
        </View>

        <View style={styles.controlsRow}>
          {!running ? (
            <Button
              label={activeSessionId ? 'Resume' : 'Start Sprint'}
              leftIcon={<Ionicons name="play" size={16} color={theme.colors.primaryForeground} />}
              loading={startFocus.isPending}
              onPress={() => {
                void handleStart();
              }}
            />
          ) : (
            <Button
              label="Pause"
              variant="secondary"
              leftIcon={<Ionicons name="pause" size={16} color={theme.colors.text} />}
              onPress={() => setRunning(false)}
            />
          )}

          {activeSessionId ? (
            <>
              <Button
                label="Complete (+XP)"
                variant="outline"
                loading={completeFocus.isPending}
                onPress={() => {
                  void handleFinish('completed');
                }}
              />
              <Button
                label={`Distraction (${distractions})`}
                variant="ghost"
                onPress={() => setDistractions((d) => d + 1)}
              />
            </>
          ) : null}
        </View>
      </View>

      <Card padding="md">
        <View style={styles.configRow}>
          <View style={{ flex: 1, minWidth: 180 }}>
            <Dropdown
              label="Linked Task"
              disabled={Boolean(activeSessionId)}
              value={linkedTaskId ?? ''}
              onChange={(v) => setLinkedTaskId(v ? v : null)}
              options={taskOptions}
            />
          </View>
          <View style={{ width: 120 }}>
            <Input
              label="Minutes"
              editable={!activeSessionId}
              keyboardType="numeric"
              value={customMinutes}
              onChangeText={(txt) => {
                setCustomMinutes(txt);
                const n = Math.max(1, Math.min(180, Number(txt) || 25));
                setSecondsLeft(n * 60);
              }}
            />
          </View>
        </View>
      </Card>

      {focusQuery.isLoading ? (
        <LoadingIndicator label="Loading focus history..." />
      ) : focusQuery.isError ? (
        <ErrorState message={focusQuery.error.message} onRetry={() => focusQuery.refetch()} />
      ) : focusQuery.data ? (
        <>
          <View style={styles.statsRow}>
            <StatHudCard
              label="Today Focus"
              value={`${focusQuery.data.todayMinutes}m`}
              icon="timer"
              accent="cyan"
              style={{ flex: 1 }}
            />
            <StatHudCard
              label="Weekly Focus"
              value={`${focusQuery.data.weeklyMinutes}m`}
              icon="flash"
              accent="primary"
              style={{ flex: 1 }}
            />
            <StatHudCard
              label="Completed Sprints"
              value={focusQuery.data.completedSessionsCount}
              icon="trophy"
              accent="gold"
              style={{ flex: 1 }}
            />
          </View>

          {focusQuery.data.sessions.length > 0 ? (
            <Card title="Recent Focus Sessions">
              <View style={styles.historyList}>
                {focusQuery.data.sessions.slice(0, 8).map((s) => (
                  <View
                    key={s.id}
                    style={[
                      styles.historyRow,
                      {
                        backgroundColor: theme.colors.surfaceMuted,
                        borderRadius: theme.radii.md,
                        padding: theme.spacing.md,
                      },
                    ]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[theme.typography.label, { color: theme.colors.text }]}>
                        {s.taskTitle ?? 'Deep Work'} ({s.mode.replace('_', ' ')})
                      </Text>
                      <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                        {s.actualMinutes}m • {s.distractionsCount} distraction(s)
                      </Text>
                    </View>
                    <Text style={[theme.typography.label, { color: theme.colors.gold }]}>
                      +{s.xpEarned} XP
                    </Text>
                  </View>
                ))}
              </View>
            </Card>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 14,
  },
  timerPanel: {
    borderWidth: 1.5,
    alignItems: 'center',
    gap: 14,
  },
  clockText: {
    fontSize: 56,
    fontWeight: '700',
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  progressTrack: {
    width: '100%',
    maxWidth: 420,
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  controlsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 10,
  },
  configRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  statsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  historyList: {
    gap: 10,
  },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
});
