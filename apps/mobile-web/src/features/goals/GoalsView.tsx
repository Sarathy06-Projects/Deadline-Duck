import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { GoalItem } from '@app/shared';
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Input,
  LoadingIndicator,
  Modal,
  Textarea,
} from '@/components/ui';
import {
  useAddMilestoneMutation,
  useCreateGoalMutation,
  useDeleteGoalMutation,
  useGoalsQuery,
  useToggleMilestoneMutation,
  useUpdateGoalMutation,
} from '@/hooks/useProductivity';
import { useToast } from '@/hooks/useToast';
import { useTheme } from '@/theme/ThemeProvider';

export function GoalsView() {
  const theme = useTheme();
  const { showToast } = useToast();

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Career');
  const [milestoneDraft, setMilestoneDraft] = useState('');
  const [milestones, setMilestones] = useState<string[]>([]);
  const [activeGoalForStep, setActiveGoalForStep] = useState<string | null>(null);
  const [inlineMilestone, setInlineMilestone] = useState<Record<string, string>>({});
  const [deleteTarget, setDeleteTarget] = useState<GoalItem | null>(null);

  const goalsQuery = useGoalsQuery();
  const createGoal = useCreateGoalMutation();
  const updateGoal = useUpdateGoalMutation();
  const addMilestone = useAddMilestoneMutation();
  const toggleMilestone = useToggleMilestoneMutation();
  const deleteGoal = useDeleteGoalMutation();

  const handleCreateGoal = async () => {
    if (!title.trim()) return;
    try {
      await createGoal.mutateAsync({
        title: title.trim(),
        description: description.trim() || undefined,
        category: category.trim() || 'Personal',
        milestones,
      });
      showToast({
        title: 'Goal created',
        description: 'Link tasks or check off milestones to earn +30 XP.',
        variant: 'success',
      });
      setTitle('');
      setDescription('');
      setMilestones([]);
      setCreateOpen(false);
    } catch (err) {
      showToast({
        title: 'Could not create goal',
        description: err instanceof Error ? err.message : 'Unable to save goal',
        variant: 'error',
      });
    }
  };

  const handleToggleMilestone = async (milestoneId: string) => {
    try {
      const res = await toggleMilestone.mutateAsync(milestoneId);
      if (res.xpEarned > 0) {
        showToast({
          title: `Milestone Achieved (+${res.xpEarned} XP)`,
          description: `Level ${res.progress.level} • ${res.progress.rankTitle}`,
          variant: 'success',
        });
      }
    } catch (err) {
      showToast({
        title: 'Failed to update milestone',
        description: err instanceof Error ? err.message : 'Error updating milestone',
        variant: 'error',
      });
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.topHeader}>
        <Text style={[theme.typography.h3, { color: theme.colors.text }]}>Active Goals</Text>
        <Button
          label="New Goal"
          size="sm"
          leftIcon={<Ionicons name="trophy-outline" size={15} color={theme.colors.primaryForeground} />}
          onPress={() => setCreateOpen(true)}
        />
      </View>

      {goalsQuery.isLoading ? (
        <LoadingIndicator label="Loading goals..." />
      ) : goalsQuery.isError ? (
        <ErrorState message={goalsQuery.error.message} onRetry={() => goalsQuery.refetch()} />
      ) : !goalsQuery.data || goalsQuery.data.length === 0 ? (
        <EmptyState
          title="No goals yet"
          description="Tap New Goal above to track long-term milestones."
        />
      ) : (
        <View style={styles.list}>
          {goalsQuery.data.map((goal) => (
            <Card key={goal.id} padding="md">
              <View style={styles.goalTop}>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[theme.typography.h3, { color: theme.colors.text }]}>
                    {goal.title}
                  </Text>
                  <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                    {goal.category} • {goal.completedTaskCount}/{goal.linkedTaskCount} tasks
                  </Text>
                </View>

                <View
                  style={[
                    styles.pctPill,
                    { backgroundColor: theme.colors.pastelLavender, borderRadius: theme.radii.full },
                  ]}
                >
                  <Text style={[theme.typography.caption, { color: theme.colors.text, fontWeight: '700' }]}>
                    {goal.progressPct}%
                  </Text>
                </View>
              </View>

              <View style={[styles.track, { backgroundColor: theme.colors.surfaceMuted }]}>
                <View
                  style={[
                    styles.fill,
                    {
                      width: `${goal.progressPct}%`,
                      backgroundColor:
                        goal.progressPct === 100 ? theme.colors.success : theme.colors.primary,
                    },
                  ]}
                />
              </View>

              {goal.milestones.length > 0 ? (
                <View style={styles.milestoneList}>
                  {goal.milestones.map((m) => (
                    <Pressable
                      key={m.id}
                      onPress={() => {
                        void handleToggleMilestone(m.id);
                      }}
                      accessibilityRole="checkbox"
                      accessibilityLabel={m.title}
                      accessibilityState={{ checked: m.isCompleted }}
                      style={styles.milestoneRow}
                    >
                      <Ionicons
                        name={m.isCompleted ? 'checkmark-circle' : 'ellipse-outline'}
                        size={19}
                        color={m.isCompleted ? theme.colors.primary : theme.colors.textMuted}
                      />
                      <Text
                        style={[
                          theme.typography.bodySmall,
                          {
                            color: m.isCompleted
                              ? theme.colors.textMuted
                              : theme.colors.textSecondary,
                            textDecorationLine: m.isCompleted ? 'line-through' : 'none',
                            flex: 1,
                          },
                        ]}
                      >
                        {m.title}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}

              {activeGoalForStep === goal.id ? (
                <View style={styles.inlineRow}>
                  <View style={{ flex: 1 }}>
                    <Input
                      placeholder="Milestone step..."
                      value={inlineMilestone[goal.id] ?? ''}
                      onChangeText={(txt) =>
                        setInlineMilestone((prev) => ({ ...prev, [goal.id]: txt }))
                      }
                    />
                  </View>
                  <Button
                    label="Save"
                    variant="secondary"
                    size="sm"
                    onPress={async () => {
                      const txt = inlineMilestone[goal.id]?.trim();
                      if (!txt) return;
                      await addMilestone.mutateAsync({ goalId: goal.id, title: txt });
                      setInlineMilestone((prev) => ({ ...prev, [goal.id]: '' }));
                      setActiveGoalForStep(null);
                    }}
                  />
                </View>
              ) : null}

              <View style={styles.goalFooter}>
                <View style={styles.goalFooterLeft}>
                  <Button
                    label="+ Milestone"
                    variant="ghost"
                    size="sm"
                    onPress={() =>
                      setActiveGoalForStep((curr) => (curr === goal.id ? null : goal.id))
                    }
                  />
                  <Button
                    label={goal.status === 'completed' ? 'Reopen' : 'Complete'}
                    variant="secondary"
                    size="sm"
                    onPress={() => {
                      void updateGoal.mutateAsync({
                        id: goal.id,
                        input: { status: goal.status === 'completed' ? 'active' : 'completed' },
                      });
                    }}
                  />
                </View>
                <Pressable
                  onPress={() => setDeleteTarget(goal)}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete ${goal.title}`}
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
        title="Create Strategic Goal"
        footer={
          <View style={styles.modalFooter}>
            <Button label="Cancel" variant="outline" size="sm" onPress={() => setCreateOpen(false)} />
            <Button
              label="Save Goal"
              size="sm"
              loading={createGoal.isPending}
              disabled={!title.trim()}
              onPress={() => {
                void handleCreateGoal();
              }}
            />
          </View>
        }
      >
        <View style={styles.modalStack}>
          <Input
            label="Goal title"
            placeholder="e.g. Launch Deadline Duck 1.0"
            value={title}
            onChangeText={setTitle}
          />
          <Textarea
            label="Description"
            placeholder="What does success look like?"
            value={description}
            onChangeText={setDescription}
            minHeight={76}
          />
          <Input label="Category" value={category} onChangeText={setCategory} />
          <View style={styles.inlineRow}>
            <View style={{ flex: 1 }}>
              <Input
                label="Milestones"
                placeholder="e.g. Ship beta APK"
                value={milestoneDraft}
                onChangeText={setMilestoneDraft}
              />
            </View>
            <Button
              label="Add"
              variant="secondary"
              size="sm"
              onPress={() => {
                if (!milestoneDraft.trim()) return;
                setMilestones((prev) => [...prev, milestoneDraft.trim()]);
                setMilestoneDraft('');
              }}
            />
          </View>
          {milestones.map((m, idx) => (
            <Text key={`${m}-${idx}`} style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
              • {m}
            </Text>
          ))}
        </View>
      </Modal>

      <ConfirmDialog
        visible={Boolean(deleteTarget)}
        title="Delete goal?"
        message={`Remove "${deleteTarget?.title ?? ''}"? Linked tasks will remain intact.`}
        confirmLabel="Delete"
        destructive
        loading={deleteGoal.isPending}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          await deleteGoal.mutateAsync(deleteTarget.id);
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
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  list: {
    gap: 12,
  },
  goalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
  },
  goalFooterLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 10,
  },
  pctPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  track: {
    height: 8,
    borderRadius: 999,
    overflow: 'hidden',
    marginTop: 12,
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
  milestoneList: {
    gap: 8,
    marginTop: 14,
  },
  milestoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 34,
  },
  inlineRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 8,
    marginTop: 12,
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
