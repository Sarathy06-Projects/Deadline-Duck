import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card } from '@/components/ui';
import { useResponsive } from '@/hooks/useResponsive';
import { useTheme } from '@/theme/ThemeProvider';

export function AuthScreenLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { isDesktop } = useResponsive();

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={[styles.root, { backgroundColor: theme.colors.background }]}
    >
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: Math.max(insets.top, 24),
            paddingBottom: Math.max(insets.bottom, 24),
            paddingHorizontal: theme.spacing.lg,
          },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.container, isDesktop && styles.desktopContainer]}>
          {!isDesktop ? (
            <View style={styles.mobileHeader}>
              <View style={[styles.mobileIcon, { backgroundColor: theme.colors.primary }]}>
                <Ionicons name="sparkles" size={24} color="#FFFFFF" />
              </View>
              <Text style={[theme.typography.h1, { color: theme.colors.text }]}>
                Deadline Duck
              </Text>
              <Text style={[theme.typography.bodySmall, { color: theme.colors.textMuted }]}>
                Tasks, habits & focus sprints in one calm flow
              </Text>
            </View>
          ) : null}

          {isDesktop ? (
            <View
              style={[
                styles.heroPanel,
                {
                  backgroundColor: theme.colors.surfaceElevated,
                  borderColor: theme.colors.border,
                  borderRadius: theme.radii.xl,
                  padding: theme.spacing.xxl,
                },
                theme.elevation('md'),
              ]}
            >
              <View style={[styles.badge, { backgroundColor: theme.colors.primarySoft, borderColor: 'transparent' }]}>
                <Ionicons name="sparkles" size={13} color={theme.colors.primary} />
                <Text style={[theme.typography.caption, { color: theme.colors.primary, fontWeight: '700' }]}>
                  DAYFLOW · MOBILE FIRST
                </Text>
              </View>

              <Text style={[theme.typography.display, styles.heroTitle, { color: theme.colors.text }]}>
                Turn Daily Execution Into Momentum.
              </Text>
              <Text style={[theme.typography.body, { color: theme.colors.textSecondary }]}>
                Tasks, calendar blocks, habit streaks, long-term goals, Pomodoro sprints, and quick
                notes unified in one calm mobile-first workspace across Web & Android.
              </Text>

              <View style={styles.perkList}>
                <View style={styles.perkRow}>
                  <Ionicons name="shield-half" size={16} color={theme.colors.primary} />
                  <Text style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}>
                    Earn XP, climb ranks, and clear daily quests
                  </Text>
                </View>
                <View style={styles.perkRow}>
                  <Ionicons name="flame" size={16} color={theme.colors.gold} />
                  <Text style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}>
                    Build habit streaks & catch at-risk deadlines early
                  </Text>
                </View>
                <View style={styles.perkRow}>
                  <Ionicons name="sync" size={16} color={theme.colors.cyan} />
                  <Text style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}>
                    Instant Neon PostgreSQL sync between Web & Android
                  </Text>
                </View>
              </View>
            </View>
          ) : null}

          <View style={styles.formColumn}>
            <Card variant="elevated" padding="lg" title={title} subtitle={subtitle}>
              {children}
            </Card>
          </View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    width: '100%',
    maxWidth: 460,
    gap: 24,
  },
  desktopContainer: {
    maxWidth: 980,
    flexDirection: 'row',
    alignItems: 'stretch',
  },
  mobileHeader: {
    alignItems: 'center',
    gap: 6,
    marginBottom: 4,
  },
  mobileIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  heroPanel: {
    flex: 1.05,
    borderWidth: 1,
    justifyContent: 'center',
    gap: 16,
  },
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  heroTitle: {
    marginTop: 2,
  },
  perkList: {
    gap: 10,
    marginTop: 6,
  },
  perkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  formColumn: {
    flex: 1,
    justifyContent: 'center',
  },
});
