import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';

export type HudAccent = 'primary' | 'gold' | 'success' | 'cyan' | 'danger';

export function StatHudCard({
  label,
  value,
  subtitle,
  icon,
  accent = 'primary',
  style,
}: {
  label: string;
  value: string | number;
  subtitle?: string;
  icon: keyof typeof Ionicons.glyphMap;
  accent?: HudAccent;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();

  const accentPalette = {
    primary: { fg: theme.colors.primary, bg: theme.colors.primarySoft },
    gold: { fg: theme.colors.gold, bg: theme.colors.goldBg },
    success: { fg: theme.colors.success, bg: theme.colors.successBg },
    cyan: { fg: theme.colors.cyan, bg: theme.colors.cyanBg },
    danger: { fg: theme.colors.danger, bg: theme.colors.dangerBg },
  }[accent];

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radii.lg,
          padding: theme.spacing.lg,
        },
        theme.elevation('sm'),
        style,
      ]}
    >
      <View style={styles.header}>
        <Text
          style={[
            theme.typography.caption,
            { color: theme.colors.textMuted, fontSize: 12, fontWeight: '600', flex: 1 },
          ]}
        >
          {label}
        </Text>
        <View style={[styles.iconWrap, { backgroundColor: accentPalette.bg }]}>
          <Ionicons name={icon} size={17} color={accentPalette.fg} />
        </View>
      </View>

      <Text
        numberOfLines={1}
        style={[
          theme.typography.display,
          { color: theme.colors.text, fontSize: 26, lineHeight: 31 },
        ]}
      >
        {value}
      </Text>

      {subtitle ? (
        <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
          {subtitle}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    gap: 6,
    minWidth: 140,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  iconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
