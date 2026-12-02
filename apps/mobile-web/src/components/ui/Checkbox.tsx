import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';
import { minTouchTarget } from '@/theme/tokens';

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
  error?: string;
}

export function Checkbox({
  checked,
  onChange,
  label,
  description,
  disabled = false,
  error,
}: CheckboxProps) {
  const theme = useTheme();

  return (
    <View>
      <Pressable
        disabled={disabled}
        onPress={() => onChange(!checked)}
        accessibilityRole="checkbox"
        accessibilityLabel={label}
        accessibilityState={{ checked, disabled }}
        style={({ pressed }) => [
          styles.row,
          {
            minHeight: minTouchTarget,
            opacity: disabled ? 0.55 : pressed ? 0.8 : 1,
          },
        ]}
      >
        <View
          style={[
            styles.box,
            {
              borderRadius: theme.radii.sm,
              borderColor: error
                ? theme.colors.danger
                : checked
                  ? theme.colors.primary
                  : theme.colors.borderStrong,
              backgroundColor: checked ? theme.colors.primary : theme.colors.surface,
            },
          ]}
        >
          {checked ? (
            <Ionicons name="checkmark" size={14} color={theme.colors.primaryForeground} />
          ) : null}
        </View>

        <View style={styles.textCol}>
          <Text style={[theme.typography.body, { color: theme.colors.text }]}>{label}</Text>
          {description ? (
            <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
              {description}
            </Text>
          ) : null}
        </View>
      </Pressable>

      {error ? (
        <Text
          accessibilityRole="alert"
          style={[theme.typography.caption, { color: theme.colors.danger }]}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 4,
  },
  box: {
    width: 22,
    height: 22,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
  },
});
