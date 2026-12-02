import React from 'react';
import { StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';
import { Button } from './Button';

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function ErrorState({
  title = 'Unable to load data',
  message,
  onRetry,
  retryLabel = 'Try again',
  style,
}: ErrorStateProps) {
  const theme = useTheme();

  return (
    <View
      accessibilityRole="alert"
      style={[
        styles.container,
        {
          borderColor: theme.colors.danger,
          backgroundColor: theme.colors.dangerBg,
          borderRadius: theme.radii.lg,
          padding: theme.spacing.lg,
        },
        style,
      ]}
    >
      <View style={styles.row}>
        <Ionicons name="alert-circle-outline" size={22} color={theme.colors.danger} />
        <View style={styles.textCol}>
          <Text style={[theme.typography.label, { color: theme.colors.danger }]}>{title}</Text>
          <Text style={[theme.typography.bodySmall, styles.message, { color: theme.colors.text }]}>
            {message}
          </Text>
        </View>
      </View>

      {onRetry ? (
        <View style={styles.retryRow}>
          <Button label={retryLabel} variant="outline" size="sm" onPress={onRetry} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  textCol: {
    flex: 1,
  },
  message: {
    marginTop: 4,
  },
  retryRow: {
    marginTop: 12,
  },
});
