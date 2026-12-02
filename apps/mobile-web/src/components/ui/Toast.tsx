import React, { useEffect } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeInDown, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useUiStore } from '@/stores/uiStore';
import { useTheme } from '@/theme/ThemeProvider';
import type { ToastItem, ToastVariant } from '@/types';
import { minTouchTarget } from '@/theme/tokens';

function ToastRow({ item }: { item: ToastItem }) {
  const theme = useTheme();
  const dismissToast = useUiStore((s) => s.dismissToast);

  useEffect(() => {
    const duration = item.durationMs ?? 4000;
    if (duration <= 0) return;
    const timer = setTimeout(() => {
      dismissToast(item.id);
    }, duration);
    return () => clearTimeout(timer);
  }, [dismissToast, item.durationMs, item.id]);

  const variantMap: Record<
    ToastVariant,
    { bg: string; border: string; iconColor: string; icon: keyof typeof Ionicons.glyphMap }
  > = {
    success: {
      bg: theme.colors.successBg,
      border: theme.colors.success,
      iconColor: theme.colors.success,
      icon: 'checkmark-circle',
    },
    info: {
      bg: theme.colors.infoBg,
      border: theme.colors.info,
      iconColor: theme.colors.info,
      icon: 'information-circle',
    },
    warning: {
      bg: theme.colors.warningBg,
      border: theme.colors.warning,
      iconColor: theme.colors.warning,
      icon: 'warning',
    },
    error: {
      bg: theme.colors.dangerBg,
      border: theme.colors.danger,
      iconColor: theme.colors.danger,
      icon: 'alert-circle',
    },
  };

  const styleMeta = variantMap[item.variant];

  return (
    <Animated.View
      entering={FadeInDown.duration(160)}
      exiting={FadeOutUp.duration(140)}
      accessibilityRole="alert"
      style={[
        styles.toast,
        {
          backgroundColor: theme.colors.surfaceElevated,
          borderColor: theme.colors.border,
          borderRadius: theme.radii.xl,
          padding: theme.spacing.md,
        },
        theme.elevation('lg'),
      ]}
    >
      <View style={[styles.iconBadge, { backgroundColor: styleMeta.bg }]}>
        <Ionicons name={styleMeta.icon} size={18} color={styleMeta.iconColor} />
      </View>
      <View style={styles.textCol}>
        <Text style={[theme.typography.label, { color: theme.colors.text }]}>{item.title}</Text>
        {item.description ? (
          <Text style={[theme.typography.caption, { color: theme.colors.textSecondary }]}>
            {item.description}
          </Text>
        ) : null}
      </View>

      <Pressable
        onPress={() => dismissToast(item.id)}
        accessibilityRole="button"
        accessibilityLabel="Dismiss notification"
        style={styles.closeBtn}
        hitSlop={8}
      >
        <Ionicons name="close" size={18} color={theme.colors.textSecondary} />
      </Pressable>
    </Animated.View>
  );
}

export function ToastViewport() {
  const toasts = useUiStore((s) => s.toasts);
  const insets = useSafeAreaInsets();

  if (toasts.length === 0) {
    return null;
  }

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.viewport,
        {
          top: Platform.OS === 'web' ? 16 : Math.max(insets.top, 12),
        },
      ]}
    >
      {toasts.map((item) => (
        <ToastRow key={item.id} item={item} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  viewport: {
    position: 'absolute',
    right: 16,
    left: 16,
    alignItems: 'center',
    zIndex: 9999,
    gap: 8,
  },
  toast: {
    width: '100%',
    maxWidth: 420,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBadge: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  textCol: {
    flex: 1,
  },
  closeBtn: {
    minWidth: minTouchTarget - 8,
    minHeight: minTouchTarget - 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
