import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
  type DimensionValue,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';

export interface LoadingIndicatorProps {
  label?: string;
  size?: 'small' | 'large';
  fullScreen?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function LoadingIndicator({
  label,
  size = 'large',
  fullScreen = false,
  style,
}: LoadingIndicatorProps) {
  const theme = useTheme();

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label ?? 'Loading content'}
      style={[
        styles.container,
        fullScreen && [styles.fullScreen, { backgroundColor: theme.colors.background }],
        style,
      ]}
    >
      <ActivityIndicator size={size} color={theme.colors.primary} />
      {label ? (
        <Text style={[theme.typography.bodySmall, styles.label, { color: theme.colors.textMuted }]}>
          {label}
        </Text>
      ) : null}
    </View>
  );
}

export function SkeletonBlock({
  width = '100%',
  height = 16,
  style,
}: {
  width?: DimensionValue;
  height?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const theme = useTheme();
  return (
    <View
      style={[
        {
          width,
          height,
          borderRadius: theme.radii.sm,
          backgroundColor: theme.colors.surfaceMuted,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  fullScreen: {
    flex: 1,
  },
  label: {
    marginTop: 10,
  },
});
