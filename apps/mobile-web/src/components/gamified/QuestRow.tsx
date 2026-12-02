import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { DailyQuestItem } from '@app/shared';
import { useTheme } from '@/theme/ThemeProvider';

export function QuestRow({ quest }: { quest: DailyQuestItem }) {
  const theme = useTheme();
  const pct = Math.min(100, Math.round((quest.progress / Math.max(1, quest.target)) * 100));

  return (
    <View
      style={[
        styles.row,
        {
          borderColor: quest.completed ? theme.colors.pastelSage : theme.colors.border,
          backgroundColor: quest.completed ? theme.colors.pastelSage : theme.colors.surfaceMuted,
          borderRadius: theme.radii.lg,
          padding: theme.spacing.md,
        },
      ]}
    >
      <View style={styles.top}>
        <View style={styles.titleRow}>
          <Ionicons
            name={quest.completed ? 'checkmark-circle' : 'ellipse-outline'}
            size={20}
            color={quest.completed ? theme.colors.primary : theme.colors.textMuted}
          />
          <Text style={[theme.typography.label, { color: theme.colors.text, flex: 1 }]}>
            {quest.title}
          </Text>
        </View>

        <View
          style={[
            styles.xpPill,
            {
              backgroundColor: theme.colors.pastelPeach,
              borderRadius: theme.radii.full,
            },
          ]}
        >
          <Text style={[theme.typography.caption, { color: theme.colors.gold, fontWeight: '700' }]}>
            +{quest.xpReward} XP
          </Text>
        </View>
      </View>

      <View style={styles.meterRow}>
        <View style={[styles.track, { backgroundColor: theme.colors.secondary }]}>
          <View
            style={[
              styles.fill,
              {
                width: `${pct}%`,
                backgroundColor: quest.completed ? theme.colors.success : theme.colors.primary,
              },
            ]}
          />
        </View>
        <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
          {quest.progress}/{quest.target}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    borderWidth: 1,
    gap: 8,
  },
  top: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  xpPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  meterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  track: {
    flex: 1,
    height: 6,
    borderRadius: 999,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: 999,
  },
});
