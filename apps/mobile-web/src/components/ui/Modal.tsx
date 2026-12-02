import React, { useEffect } from 'react';
import {
  KeyboardAvoidingView,
  Modal as RNModal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated, { FadeIn, SlideInDown, ZoomIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '@/hooks/useResponsive';
import { useTheme } from '@/theme/ThemeProvider';
import { minTouchTarget } from '@/theme/tokens';

export interface ModalProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  maxWidth?: number;
  closeOnBackdropPress?: boolean;
  footer?: React.ReactNode;
  children: React.ReactNode;
}

export function Modal({
  visible,
  onClose,
  title,
  description,
  maxWidth = 500,
  closeOnBackdropPress = true,
  footer,
  children,
}: ModalProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { isMobile } = useResponsive();

  useEffect(() => {
    if (!visible || Platform.OS !== 'web' || typeof window === 'undefined') {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, visible]);

  return (
    <RNModal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.root}
      >
        <Animated.View
          entering={FadeIn.duration(160)}
          style={[
            styles.backdrop,
            isMobile ? styles.backdropMobile : styles.backdropDesktop,
            { backgroundColor: theme.colors.overlay },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close dialog backdrop"
            style={StyleSheet.absoluteFill}
            onPress={closeOnBackdropPress ? onClose : undefined}
          />

          <Animated.View
            entering={isMobile ? SlideInDown.duration(220) : ZoomIn.duration(170)}
            accessibilityViewIsModal
            style={[
              styles.card,
              {
                maxWidth: isMobile ? '100%' : maxWidth,
                backgroundColor: theme.colors.surfaceElevated,
                borderColor: theme.colors.border,
                borderRadius: isMobile ? 0 : theme.radii.xl,
                borderTopLeftRadius: 24,
                borderTopRightRadius: 24,
                paddingHorizontal: theme.spacing.xl,
                paddingTop: isMobile ? 10 : theme.spacing.xl,
                paddingBottom: isMobile ? Math.max(insets.bottom, 20) : theme.spacing.xl,
              },
              theme.elevation('lg'),
            ]}
          >
            {isMobile ? (
              <View style={styles.grabberWrap}>
                <View style={[styles.grabber, { backgroundColor: theme.colors.borderStrong }]} />
              </View>
            ) : null}
            {(title || description) && (
              <View style={[styles.header, { marginBottom: theme.spacing.md }]}>
                <View style={styles.headerText}>
                  {title ? (
                    <Text style={[theme.typography.h2, { color: theme.colors.text }]}>
                      {title}
                    </Text>
                  ) : null}
                  {description ? (
                    <Text
                      style={[
                        theme.typography.bodySmall,
                        styles.description,
                        { color: theme.colors.textMuted },
                      ]}
                    >
                      {description}
                    </Text>
                  ) : null}
                </View>

                <Pressable
                  onPress={onClose}
                  accessibilityRole="button"
                  accessibilityLabel="Close modal"
                  style={({ pressed }) => [
                    styles.closeBtn,
                    {
                      borderRadius: theme.radii.full,
                      backgroundColor: pressed ? theme.colors.surfaceMuted : 'transparent',
                    },
                  ]}
                  hitSlop={8}
                >
                  <Ionicons name="close" size={20} color={theme.colors.textMuted} />
                </Pressable>
              </View>
            )}

            <ScrollView style={styles.body} showsVerticalScrollIndicator={false}>
              {children}
            </ScrollView>

            {footer ? (
              <View
                style={[
                  styles.footer,
                  {
                    borderTopColor: theme.colors.border,
                    marginTop: theme.spacing.lg,
                    paddingTop: theme.spacing.md,
                  },
                ]}
              >
                {footer}
              </View>
            ) : null}
          </Animated.View>
        </Animated.View>
      </KeyboardAvoidingView>
    </RNModal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  backdrop: {
    flex: 1,
    alignItems: 'center',
  },
  backdropMobile: {
    justifyContent: 'flex-end',
    padding: 0,
  },
  backdropDesktop: {
    justifyContent: 'center',
    padding: 16,
  },
  card: {
    width: '100%',
    maxHeight: '90%',
    borderWidth: 1,
  },
  grabberWrap: {
    alignItems: 'center',
    paddingBottom: 12,
  },
  grabber: {
    width: 38,
    height: 5,
    borderRadius: 999,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 12,
  },
  headerText: {
    flex: 1,
  },
  description: {
    marginTop: 4,
  },
  closeBtn: {
    width: minTouchTarget,
    height: minTouchTarget,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    flexGrow: 0,
  },
  footer: {
    borderTopWidth: 1,
  },
});
