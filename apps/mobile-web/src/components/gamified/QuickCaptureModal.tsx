import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { TASK_XP_BY_PRIORITY, type TaskPriority } from '@app/shared';
import { Button, Checkbox, Input, Modal, Tabs, Textarea } from '@/components/ui';
import { useCreateNoteMutation, useCreateTaskMutation } from '@/hooks/useProductivity';
import { useToast } from '@/hooks/useToast';
import { useUiStore } from '@/stores/uiStore';
import { useTheme } from '@/theme/ThemeProvider';

const PRIORITY_PILLS: { value: TaskPriority; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'urgent', label: 'Urgent' },
];

export function QuickCaptureModal() {
  const theme = useTheme();
  const visible = useUiStore((s) => s.quickCaptureOpen);
  const setOpen = useUiStore((s) => s.setQuickCaptureOpen);
  const { showToast } = useToast();

  const [mode, setMode] = useState<'task' | 'note'>('task');
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [isMyDay, setIsMyDay] = useState(true);

  const createTask = useCreateTaskMutation();
  const createNote = useCreateNoteMutation();

  const resetAndClose = () => {
    setTitle('');
    setDetails('');
    setPriority('medium');
    setIsMyDay(true);
    setOpen(false);
  };

  const handleSave = async () => {
    if (title.trim().length === 0) return;

    try {
      if (mode === 'task') {
        await createTask.mutateAsync({
          title: title.trim(),
          description: details.trim() || undefined,
          priority,
          energyLevel: 'medium',
          category: 'General',
          tags: [],
          estimatedMinutes: 25,
          recurrence: 'none',
          isMyDay,
        });
        showToast({
          title: 'Task added',
          description: `+${TASK_XP_BY_PRIORITY[priority]} XP upon completion.`,
          variant: 'success',
        });
      } else {
        await createNote.mutateAsync({
          title: title.trim(),
          content: details.trim(),
          folder: 'Inbox',
          tags: [],
          isPinned: false,
        });
        showToast({
          title: 'Saved to Notes',
          variant: 'info',
        });
      }
      resetAndClose();
    } catch (err) {
      showToast({
        title: 'Capture failed',
        description: err instanceof Error ? err.message : 'Unable to save item',
        variant: 'error',
      });
    }
  };

  const isPending = createTask.isPending || createNote.isPending;

  return (
    <Modal
      visible={visible}
      onClose={resetAndClose}
      title="Quick Capture"
      footer={
        <View style={styles.footer}>
          <Button label="Cancel" variant="outline" size="sm" onPress={resetAndClose} />
          <Button
            label={mode === 'task' ? 'Add Task' : 'Save Note'}
            size="sm"
            loading={isPending}
            disabled={title.trim().length === 0}
            onPress={() => {
              void handleSave();
            }}
          />
        </View>
      }
    >
      <View style={styles.stack}>
        <Tabs
          activeKey={mode}
          onChange={setMode}
          items={[
            { key: 'task', label: 'Task' },
            { key: 'note', label: 'Note' },
          ]}
        />

        <Input
          label={mode === 'task' ? 'Title' : 'Note title'}
          placeholder={mode === 'task' ? 'e.g. Finish architecture draft' : 'e.g. Weekend sprint idea'}
          value={title}
          onChangeText={setTitle}
        />

        {mode === 'task' ? (
          <>
            <View style={styles.priorityWrap}>
              <View style={styles.priorityLabelRow}>
                <Text style={[theme.typography.label, { color: theme.colors.text }]}>
                  Priority
                </Text>
                <Text style={[theme.typography.caption, { color: theme.colors.gold, fontWeight: '600' }]}>
                  +{TASK_XP_BY_PRIORITY[priority]} XP
                </Text>
              </View>
              <View style={styles.pillRow}>
                {PRIORITY_PILLS.map((opt) => {
                  const selected = opt.value === priority;
                  return (
                    <Pressable
                      key={opt.value}
                      onPress={() => setPriority(opt.value)}
                      accessibilityRole="radio"
                      accessibilityLabel={opt.label}
                      accessibilityState={{ selected }}
                      style={[
                        styles.priorityPill,
                        {
                          backgroundColor: selected ? theme.colors.primary : theme.colors.surfaceMuted,
                          borderColor: selected ? theme.colors.primary : theme.colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          theme.typography.caption,
                          {
                            color: selected ? theme.colors.primaryForeground : theme.colors.text,
                            fontWeight: '600',
                          },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <Checkbox
              checked={isMyDay}
              onChange={setIsMyDay}
              label="Show in Today"
            />
          </>
        ) : null}

        <Textarea
          label={mode === 'task' ? 'Notes (optional)' : 'Details'}
          placeholder="Optional context..."
          value={details}
          onChangeText={setDetails}
          minHeight={76}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  stack: {
    gap: 14,
  },
  priorityWrap: {
    gap: 8,
  },
  priorityLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pillRow: {
    flexDirection: 'row',
    gap: 8,
  },
  priorityPill: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footer: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
  },
});
