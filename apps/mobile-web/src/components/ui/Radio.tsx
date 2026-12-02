import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { minTouchTarget } from '@/theme/tokens';

export interface RadioOption<T extends string> {
  value: T;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface RadioGroupProps<T extends string> {
  label?: string;
  value: T;
  options: RadioOption<T>[];
  onChange: (value: T) => void;
  direction?: 'vertical' | 'horizontal';
}

export function RadioGroup<T extends string>({
  label,
  value,
  options,
  onChange,
  direction = 'vertical',
}: RadioGroupProps<T>) {
  const theme = useTheme();

  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label}>
      {label ? (
        <Text style={[theme.typography.label, styles.groupLabel, { color: theme.colors.text }]}>
          {label}
        </Text>
      ) : null}

      <View
        style={[
          styles.options,
          direction === 'horizontal' ? styles.horizontal : styles.vertical,
          { gap: theme.spacing.sm },
        ]}
      >
        {options.map((opt) => {
          const selected = opt.value === value;
          return (
            <Pressable
              key={opt.value}
              disabled={opt.disabled}
              onPress={() => onChange(opt.value)}
              accessibilityRole="radio"
              accessibilityLabel={opt.label}
              accessibilityState={{ selected, disabled: Boolean(opt.disabled) }}
              style={({ pressed }) => [
                styles.option,
                {
                  minHeight: minTouchTarget,
                  borderRadius: theme.radii.md,
                  borderColor: selected ? theme.colors.primary : theme.colors.border,
                  backgroundColor: selected ? theme.colors.primarySoft : theme.colors.surface,
                  opacity: opt.disabled ? 0.5 : pressed ? 0.85 : 1,
                  paddingHorizontal: theme.spacing.md,
                  paddingVertical: theme.spacing.sm,
                },
              ]}
            >
              <View
                style={[
                  styles.outerCircle,
                  {
                    borderColor: selected ? theme.colors.primary : theme.colors.borderStrong,
                  },
                ]}
              >
                {selected ? (
                  <View
                    style={[styles.innerDot, { backgroundColor: theme.colors.primary }]}
                  />
                ) : null}
              </View>

              <View style={styles.textCol}>
                <Text style={[theme.typography.label, { color: theme.colors.text }]}>
                  {opt.label}
                </Text>
                {opt.description ? (
                  <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                    {opt.description}
                  </Text>
                ) : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  groupLabel: {
    marginBottom: 8,
  },
  options: {
    flexWrap: 'wrap',
  },
  vertical: {
    flexDirection: 'column',
  },
  horizontal: {
    flexDirection: 'row',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    gap: 10,
  },
  outerCircle: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  innerDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  textCol: {
    flexShrink: 1,
  },
});
