import React, { forwardRef, useState, type ComponentRef } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';
import { useTheme } from '@/theme/ThemeProvider';
import { minTouchTarget } from '@/theme/tokens';

export type TextInputHandle = ComponentRef<typeof TextInput>;

export interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  helperText?: string;
  leftAdornment?: React.ReactNode;
  rightAdornment?: React.ReactNode;
  enablePasswordToggle?: boolean;
  containerStyle?: StyleProp<ViewStyle>;
}

export const Input = forwardRef<TextInputHandle, InputProps>(function Input(
  {
    label,
    error,
    helperText,
    leftAdornment,
    rightAdornment,
    enablePasswordToggle = false,
    secureTextEntry,
    containerStyle,
    style,
    editable = true,
    onFocus,
    onBlur,
    accessibilityLabel,
    ...rest
  },
  ref,
) {
  const theme = useTheme();
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);

  const isPasswordField = Boolean(secureTextEntry) || enablePasswordToggle;
  const effectiveSecure = isPasswordField ? !revealed : false;
  const borderColor = error
    ? theme.colors.danger
    : focused
      ? theme.colors.primary
      : theme.colors.border;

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

      <View
        style={[
          styles.fieldContainer,
          {
            minHeight: 46,
            borderRadius: theme.radii.md,
            borderColor,
            borderWidth: focused || error ? 1.5 : 1,
            backgroundColor: editable ? theme.colors.surfaceMuted : theme.colors.secondary,
            paddingHorizontal: theme.spacing.md,
          },
        ]}
      >
        {leftAdornment ? <View style={styles.adornmentLeft}>{leftAdornment}</View> : null}

        <TextInput
          ref={ref}
          {...rest}
          editable={editable}
          secureTextEntry={effectiveSecure}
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
            styles.input,
            { color: theme.colors.text },
            style,
          ]}
        />

        {enablePasswordToggle ? (
          <Pressable
            onPress={() => setRevealed((prev) => !prev)}
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
            style={styles.toggleBtn}
            hitSlop={8}
          >
            <Text style={[theme.typography.caption, { color: theme.colors.primary }]}>
              {revealed ? 'Hide' : 'Show'}
            </Text>
          </Pressable>
        ) : (
          rightAdornment && <View style={styles.adornmentRight}>{rightAdornment}</View>
        )}
      </View>

      {error ? (
        <Text
          accessibilityRole="alert"
          style={[theme.typography.caption, styles.message, { color: theme.colors.danger }]}
        >
          {error}
        </Text>
      ) : helperText ? (
        <Text
          style={[theme.typography.caption, styles.message, { color: theme.colors.textMuted }]}
        >
          {helperText}
        </Text>
      ) : null}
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
  fieldContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
  },
  input: {
    flex: 1,
    minHeight: minTouchTarget,
    paddingVertical: 10,
  },
  adornmentLeft: {
    marginRight: 8,
  },
  adornmentRight: {
    marginLeft: 8,
  },
  toggleBtn: {
    minHeight: minTouchTarget,
    minWidth: minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 4,
  },
  message: {
    marginTop: 5,
  },
});
