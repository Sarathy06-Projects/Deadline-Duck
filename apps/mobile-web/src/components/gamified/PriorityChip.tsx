import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { TaskPriority } from '@app/shared';
import { useTheme } from '@/theme/ThemeProvider';

export function PriorityChip({ priority }: { priority: TaskPriority }) {
  const theme = useTheme();

  const meta: Record<
    TaskPriority,
    { label: string; fg: string; bg: string; icon: keyof typeof Ionicons.glyphMap }
  > = {
    urgent: {
      label: 'URGENT',
      fg: theme.colors.danger,
      bg: theme.colors.dangerBg,
      icon: 'alert-circle',
    },
    high: {
      label: 'HIGH',
      fg: theme.colors.gold,
      bg: theme.colors.goldBg,
      icon: 'arrow-up-circle',
    },
    medium: {
      label: 'MEDIUM',
      fg: theme.colors.cyan,
      bg: theme.colors.cyanBg,
      icon: 'remove-circle-outline',
    },
    low: {
      label: 'LOW',
      fg: theme.colors.textMuted,
      bg: theme.colors.surfaceMuted,
      icon: 'arrow-down-circle-outline',
    },
  };

  const current = meta[priority];

  return (
    <View
      style={[
        styles.chip,
        {
          backgroundColor: current.bg,
          borderRadius: theme.radii.full,
        },
      ]}
    >
      <Ionicons name={current.icon} size={12} color={current.fg} />
      <Text style={[theme.typography.caption, { color: current.fg, fontSize: 11, fontWeight: '700' }]}>
        {current.label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
  },
});
