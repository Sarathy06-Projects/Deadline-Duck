import React, { useEffect } from 'react';
import {
  Modal as RNModal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { SlideInLeft, SlideInRight } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useBackHandler } from '@/hooks/useBackHandler';
import { useTheme } from '@/theme/ThemeProvider';
import { minTouchTarget } from '@/theme/tokens';

export interface DrawerProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  side?: 'left' | 'right';
  width?: number;
  children: React.ReactNode;
}

export function Drawer({
  visible,
  onClose,
  title,
  side = 'left',
  width = 300,
  children,
}: DrawerProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  useBackHandler(() => {
    if (visible) {
      onClose();
      return true;
    }
    return false;
  }, visible);

  useEffect(() => {
    if (!visible || Platform.OS !== 'web' || typeof window === 'undefined') {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose, visible]);

  return (
    <RNModal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View
        style={[
          styles.backdrop,
          {
            backgroundColor: theme.colors.overlay,
            justifyContent: side === 'left' ? 'flex-start' : 'flex-end',
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close drawer backdrop"
          style={StyleSheet.absoluteFill}
          onPress={onClose}
        />

        <Animated.View
          entering={side === 'left' ? SlideInLeft.duration(180) : SlideInRight.duration(180)}
          accessibilityViewIsModal
          style={[
            styles.panel,
            {
              width,
              maxWidth: '86%',
              backgroundColor: theme.colors.surface,
              borderColor: theme.colors.border,
              borderRightWidth: side === 'left' ? 1 : 0,
              borderLeftWidth: side === 'right' ? 1 : 0,
              paddingTop: Math.max(insets.top, theme.spacing.lg),
              paddingBottom: Math.max(insets.bottom, theme.spacing.lg),
              paddingHorizontal: theme.spacing.lg,
            },
            theme.elevation('lg'),
          ]}
        >
          <View style={[styles.header, { marginBottom: theme.spacing.lg }]}>
            <Text style={[theme.typography.h3, { color: theme.colors.text }]}>
              {title ?? 'Menu'}
            </Text>
            <Pressable
              onPress={onClose}
              accessibilityRole="button"
              accessibilityLabel="Close drawer"
              style={styles.closeBtn}
              hitSlop={8}
            >
              <Ionicons name="close" size={20} color={theme.colors.textMuted} />
            </Pressable>
          </View>

          <View style={styles.content}>{children}</View>
        </Animated.View>
      </View>
    </RNModal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    flexDirection: 'row',
  },
  panel: {
    height: '100%',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  closeBtn: {
    width: minTouchTarget,
    height: minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
});
