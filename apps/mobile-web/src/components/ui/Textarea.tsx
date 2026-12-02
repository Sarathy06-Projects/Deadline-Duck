import React, { forwardRef, useState, type ComponentRef } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';

export interface TextareaProps extends TextInputProps {
  label?: string;
  error?: string;
  helperText?: string;
  minHeight?: number;
  maxLength?: number;
  showCount?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
}

export const Textarea = forwardRef<ComponentRef<typeof TextInput>, TextareaProps>(function Textarea(
  {
    label,
    error,
    helperText,
    minHeight = 108,
    maxLength,
    showCount = false,
    value,
    editable = true,
    containerStyle,
    style,
    onFocus,
    onBlur,
    accessibilityLabel,
    ...rest
  },
  ref,
) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);

  const borderColor = error
    ? theme.colors.danger
    : focused
      ? theme.colors.primary
      : theme.colors.border;

  const charCount = typeof value === 'string' ? value.length : 0;

  return (
    <View style={[styles.wrapper, containerStyle]}>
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

      <TextInput
        ref={ref}
        {...rest}
        value={value}
        maxLength={maxLength}
        editable={editable}
        multiline
        textAlignVertical="top"
        accessibilityLabel={accessibilityLabel ?? label ?? rest.placeholder}
        placeholderTextColor={theme.colors.textMuted}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[
          theme.typography.body,
          styles.textarea,
          {
            minHeight,
            borderColor,
            borderWidth: focused || error ? 1.5 : 1,
            borderRadius: theme.radii.md,
            backgroundColor: editable ? theme.colors.surfaceMuted : theme.colors.secondary,
            color: theme.colors.text,
            padding: theme.spacing.md,
          },
          style,
        ]}
      />

      <View style={styles.footerRow}>
        <View style={styles.messageCol}>
          {error ? (
            <Text
              accessibilityRole="alert"
              style={[theme.typography.caption, { color: theme.colors.danger }]}
            >
              {error}
            </Text>
          ) : helperText ? (
            <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
              {helperText}
            </Text>
          ) : null}
        </View>

        {showCount ? (
          <Text style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
            {maxLength ? `${charCount}/${maxLength}` : charCount}
          </Text>
        ) : null}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  label: {
    marginBottom: 6,
  },
  textarea: {
    borderWidth: 1.5,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginTop: 5,
    gap: 8,
  },
  messageCol: {
    flex: 1,
  },
});
