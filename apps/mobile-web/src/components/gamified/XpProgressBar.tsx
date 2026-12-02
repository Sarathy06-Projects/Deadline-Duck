import React, { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import type { UserProgress } from '@app/shared';
import { useTheme } from '@/theme/ThemeProvider';
import { StreakBadge } from './StreakBadge';

export function XpProgressBar({
  progress,
  compact = false,
}: {
  progress: UserProgress;
  compact?: boolean;
}) {
  const theme = useTheme();
  const widthPct = useSharedValue(progress.progressPct);

  useEffect(() => {
    widthPct.set(withTiming(progress.progressPct, { duration: 420 }));
  }, [progress.progressPct, widthPct]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${Math.max(4, Math.min(100, widthPct.value))}%`,
  }));

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radii.lg,
          padding: compact ? theme.spacing.md : theme.spacing.lg,
        },
        theme.elevation('sm'),
      ]}
    >
      <View style={styles.topRow}>
        <View style={styles.rankCluster}>
          <View
            style={[
              styles.levelPill,
              {
                backgroundColor: theme.colors.pastelLavender,
                borderColor: 'transparent',
                borderRadius: theme.radii.full,
              },
            ]}
          >
            <Ionicons name="sparkles" size={13} color={theme.colors.text} />
            <Text style={[theme.typography.caption, { color: theme.colors.text, fontWeight: '700' }]}>
              LV {String(progress.level).padStart(2, '0')}
            </Text>
          </View>

          <View>
            <Text style={[theme.typography.h3, { color: theme.colors.text }]}>
              {progress.rankTitle}
            </Text>
            {!compact ? (
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                {progress.xp.toLocaleString()} Total XP
              </Text>
            ) : null}
          </View>
        </View>

        <StreakBadge streak={progress.currentStreak} />
      </View>

      <View
        style={[
          styles.track,
          {
            backgroundColor: theme.colors.secondary,
            borderRadius: theme.radii.full,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.fill,
            {
              backgroundColor: theme.colors.primary,
              borderRadius: theme.radii.full,
            },
            fillStyle,
          ]}
        />
      </View>

      <View style={styles.bottomRow}>
        <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
          {progress.xpIntoLevel} / {progress.xpForNextLevel} XP to Level {progress.level + 1}
        </Text>
        <Text style={[theme.typography.caption, { color: theme.colors.primary, fontWeight: '700' }]}>
          {progress.progressPct}%
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  rankCluster: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  levelPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  track: {
    height: 7,
    width: '100%',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
});
