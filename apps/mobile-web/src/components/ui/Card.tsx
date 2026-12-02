import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';

export interface CardProps {
  title?: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  footer?: React.ReactNode;
  variant?: 'default' | 'elevated' | 'outlined';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  style?: StyleProp<ViewStyle>;
  children: React.ReactNode;
}

export function Card({
  title,
  subtitle,
  headerRight,
  footer,
  variant = 'default',
  padding = 'lg',
  style,
  children,
}: CardProps) {
  const theme = useTheme();

  const paddingValue =
    padding === 'none'
      ? 0
      : padding === 'sm'
        ? theme.spacing.md
        : padding === 'md'
          ? theme.spacing.lg
          : theme.spacing.xl;

  const surfaceColor =
    variant === 'elevated' ? theme.colors.surfaceElevated : theme.colors.surface;

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: surfaceColor,
          borderColor: variant === 'outlined' ? theme.colors.borderStrong : theme.colors.border,
          borderRadius: theme.radii.xl,
          padding: paddingValue,
        },
        variant === 'elevated' ? theme.elevation('md') : theme.elevation('sm'),
        style,
      ]}
    >
      {title || subtitle || headerRight ? (
        <View style={[styles.header, { marginBottom: theme.spacing.md }]}>
          <View style={styles.headerText}>
            {title ? (
              <Text style={[theme.typography.h3, { color: theme.colors.text }]}>{title}</Text>
            ) : null}
            {subtitle ? (
              <Text
                style={[
                  theme.typography.bodySmall,
                  styles.subtitle,
                  { color: theme.colors.textMuted },
                ]}
              >
                {subtitle}
              </Text>
            ) : null}
          </View>
          {headerRight ? <View style={styles.headerRight}>{headerRight}</View> : null}
        </View>
      ) : null}

      <View>{children}</View>

      {footer ? (
        <View
          style={[
            styles.footer,
            {
              borderTopColor: theme.colors.border,
              marginTop: theme.spacing.lg,
              paddingTop: theme.spacing.md,
            },
          ]}
        >
          {footer}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerText: {
    flex: 1,
  },
  subtitle: {
    marginTop: 2,
  },
  headerRight: {
    alignSelf: 'center',
  },
  footer: {
    borderTopWidth: 1,
  },
});
