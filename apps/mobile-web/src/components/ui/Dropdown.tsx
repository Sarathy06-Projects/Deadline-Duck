import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/theme/ThemeProvider';
import { minTouchTarget } from '@/theme/tokens';
import { Modal } from './Modal';

export interface DropdownOption<T extends string = string> {
  label: string;
  value: T;
  description?: string;
}

export interface DropdownProps<T extends string = string> {
  label?: string;
  placeholder?: string;
  value: T | null;
  options: DropdownOption<T>[];
  onChange: (value: T) => void;
  error?: string;
  disabled?: boolean;
}

export function Dropdown<T extends string = string>({
  label,
  placeholder = 'Select an option',
  value,
  options,
  onChange,
  error,
  disabled = false,
}: DropdownProps<T>) {
  const theme = useTheme();
  const [open, setOpen] = useState(false);

  const selectedOption = useMemo(
    () => options.find((opt) => opt.value === value) ?? null,
    [options, value],
  );

  return (
    <View style={styles.wrapper}>
      {label ? (
        <Text
          style={[
            theme.typography.label,
            styles.label,
            { color: error ? theme.colors.danger : theme.colors.text },
          ]}
        >
          {label}
        </Text>
      ) : null}

      <Pressable
        disabled={disabled}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={label ?? placeholder}
        accessibilityState={{ expanded: open, disabled }}
        style={({ pressed }) => [
          styles.trigger,
          {
            minHeight: 46,
            borderRadius: theme.radii.md,
            borderColor: error ? theme.colors.danger : theme.colors.border,
            backgroundColor: disabled ? theme.colors.secondary : theme.colors.surfaceMuted,
            paddingHorizontal: theme.spacing.md,
            opacity: disabled ? 0.55 : pressed ? 0.85 : 1,
          },
        ]}
      >
        <Text
          numberOfLines={1}
          style={[
            theme.typography.body,
            {
              color: selectedOption ? theme.colors.text : theme.colors.textMuted,
              flex: 1,
            },
          ]}
        >
          {selectedOption ? selectedOption.label : placeholder}
        </Text>
        <Ionicons name="chevron-down" size={18} color={theme.colors.textMuted} />
      </Pressable>

      {error ? (
        <Text
          accessibilityRole="alert"
          style={[theme.typography.caption, styles.error, { color: theme.colors.danger }]}
        >
          {error}
        </Text>
      ) : null}

      <Modal
        visible={open}
        onClose={() => setOpen(false)}
        title={label ?? 'Choose option'}
        maxWidth={420}
      >
        <FlatList
          data={options}
          keyExtractor={(item) => item.value}
          scrollEnabled={false}
          ItemSeparatorComponent={() => <View style={{ height: 6 }} />}
          renderItem={({ item }) => {
            const isSelected = item.value === value;
            return (
              <Pressable
                onPress={() => {
                  onChange(item.value);
                  setOpen(false);
                }}
                accessibilityRole="menuitem"
                accessibilityState={{ selected: isSelected }}
                style={({ pressed }) => [
                  styles.optionRow,
                  {
                    minHeight: minTouchTarget,
                    borderRadius: theme.radii.md,
                    borderColor: 'transparent',
                    backgroundColor: isSelected
                      ? theme.colors.pastelSky
                      : pressed
                        ? theme.colors.surfaceMuted
                        : theme.colors.surfaceMuted,
                    paddingHorizontal: theme.spacing.md,
                    paddingVertical: theme.spacing.sm,
                  },
                ]}
              >
                <View style={styles.optionText}>
                  <Text style={[theme.typography.label, { color: theme.colors.text }]}>
                    {item.label}
                  </Text>
                  {item.description ? (
                    <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
                      {item.description}
                    </Text>
                  ) : null}
                </View>

                {isSelected ? (
                  <Ionicons name="checkmark-circle" size={20} color={theme.colors.primary} />
                ) : null}
              </Pressable>
            );
          }}
        />
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  label: {
    marginBottom: 6,
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    gap: 8,
  },
  error: {
    marginTop: 5,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    gap: 10,
  },
  optionText: {
    flex: 1,
  },
});
