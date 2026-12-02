import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useTheme } from '@/theme/ThemeProvider';
import { minTouchTarget } from '@/theme/tokens';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends Omit<PressableProps, 'style' | 'children'> {
  label: string;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  label,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  style,
  onPressIn,
  onPressOut,
  accessibilityLabel,
  ...rest
}: ButtonProps) {
  const theme = useTheme();
  const scale = useSharedValue(1);
  const isDisabled = disabled || loading;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const palette = {
    primary: {
      bg: theme.colors.primary,
      border: theme.colors.primary,
      text: theme.colors.primaryForeground,
    },
    secondary: {
      bg: theme.colors.secondary,
      border: 'transparent',
      text: theme.colors.secondaryForeground,
    },
    outline: {
      bg: theme.colors.surface,
      border: theme.colors.borderStrong,
      text: theme.colors.primary,
    },
    ghost: {
      bg: 'transparent',
      border: 'transparent',
      text: theme.colors.primary,
    },
    danger: {
      bg: theme.colors.danger,
      border: theme.colors.danger,
      text: '#FFFFFF',
    },
  }[variant];

  const sizeStyles: Record<ButtonSize, { minHeight: number; paddingHorizontal: number; fontSize: number }> = {
    sm: { minHeight: minTouchTarget, paddingHorizontal: theme.spacing.md, fontSize: 13 },
    md: { minHeight: 46, paddingHorizontal: theme.spacing.lg, fontSize: 15 },
    lg: { minHeight: 52, paddingHorizontal: theme.spacing.xl, fontSize: 16 },
  };
  const currentSize = sizeStyles[size];

  return (
    <Animated.View
      style={[
        animatedStyle,
        { alignSelf: fullWidth ? 'stretch' : 'flex-start' },
        style,
      ]}
    >
      <Pressable
        {...rest}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? label}
        accessibilityState={{ disabled: isDisabled, busy: loading }}
        onPressIn={(e) => {
          if (!isDisabled) {
            scale.set(withTiming(0.98, { duration: 90 }));
          }
          onPressIn?.(e);
        }}
        onPressOut={(e) => {
          scale.set(withTiming(1, { duration: 120 }));
          onPressOut?.(e);
        }}
        style={({ pressed }) => [
          styles.base,
          {
            backgroundColor: palette.bg,
            borderColor: palette.border,
            borderRadius: theme.radii.full,
            minHeight: currentSize.minHeight,
            paddingHorizontal: currentSize.paddingHorizontal,
            opacity: isDisabled ? 0.5 : pressed ? 0.88 : 1,
          },
        ]}
      >
        <View style={styles.content}>
          {loading ? (
            <ActivityIndicator
              size="small"
              color={palette.text}
              accessibilityLabel="Loading"
              style={styles.spinner}
            />
          ) : (
            leftIcon && <View style={styles.iconLeft}>{leftIcon}</View>
          )}
          <Text
            numberOfLines={1}
            style={[
              styles.label,
              {
                color: palette.text,
                fontSize: currentSize.fontSize,
              },
            ]}
          >
            {label}
          </Text>
          {!loading && rightIcon && <View style={styles.iconRight}>{rightIcon}</View>}
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontWeight: '600',
  },
  spinner: {
    marginRight: 8,
  },
  iconLeft: {
    marginRight: 8,
  },
  iconRight: {
    marginLeft: 8,
  },
});
