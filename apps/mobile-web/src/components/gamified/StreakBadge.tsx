import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';

export function StreakBadge({
  streak,
  label,
}: {
  streak: number;
  label?: string;
}) {
  const theme = useTheme();
  const active = streak > 0;

  return (
    <View
      accessibilityLabel={`${streak} day streak`}
      style={[
        styles.badge,
        {
          backgroundColor: active ? theme.colors.goldBg : theme.colors.surfaceMuted,
          borderColor: active ? 'transparent' : theme.colors.border,
          borderRadius: theme.radii.full,
        },
      ]}
    >
      <Ionicons
        name={active ? 'flame' : 'flame-outline'}
        size={14}
        color={active ? theme.colors.gold : theme.colors.textMuted}
      />
      <Text
        style={[
          theme.typography.caption,
          {
            color: active ? theme.colors.gold : theme.colors.textMuted,
            fontWeight: '700',
          },
        ]}
      >
        {streak}d {label ?? 'Streak'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: 1,
  },
});
