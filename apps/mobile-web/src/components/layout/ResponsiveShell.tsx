import React, { useMemo } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { usePathname, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { QuickCaptureModal } from '@/components/gamified/QuickCaptureModal';
import { Button } from '@/components/ui/Button';
import { Drawer } from '@/components/ui/Drawer';
import { useResponsive } from '@/hooks/useResponsive';
import { useAuthStore } from '@/stores/authStore';
import { useUiStore } from '@/stores/uiStore';
import { useTheme } from '@/theme/ThemeProvider';
import { minTouchTarget } from '@/theme/tokens';
import type { NavIconKey, NavItem } from '@/types';
import { getInitials } from '@/utils/format';

const NAV_ITEMS: NavItem[] = [
  { key: 'overview', label: 'Today', href: '/(dashboard)', icon: 'overview', primaryTab: true },
  { key: 'planner', label: 'Planner', href: '/(dashboard)/planner', icon: 'planner', primaryTab: true },
  { key: 'tasks', label: 'Tasks', href: '/(dashboard)/tasks', icon: 'tasks', primaryTab: true },
  { key: 'habits', label: 'Habits', href: '/(dashboard)/habits', icon: 'habits', primaryTab: true },
  { key: 'focus', label: 'Focus', href: '/(dashboard)/focus', icon: 'focus', primaryTab: true },
  { key: 'goals', label: 'Goals', href: '/(dashboard)/goals', icon: 'goals' },
  { key: 'notes', label: 'Notes', href: '/(dashboard)/notes', icon: 'notes' },
  { key: 'insights', label: 'Insights', href: '/(dashboard)/insights', icon: 'insights' },
  { key: 'settings', label: 'Settings', href: '/(dashboard)/settings', icon: 'settings' },
];

const PRIMARY_MOBILE_TABS = NAV_ITEMS.filter((item) => item.primaryTab);

function iconNameForNav(icon: NavIconKey, active: boolean): keyof typeof Ionicons.glyphMap {
  switch (icon) {
    case 'overview':
      return active ? 'sunny' : 'sunny-outline';
    case 'planner':
      return active ? 'calendar' : 'calendar-outline';
    case 'tasks':
      return active ? 'checkmark-circle' : 'checkmark-circle-outline';
    case 'habits':
      return active ? 'flame' : 'flame-outline';
    case 'goals':
      return active ? 'trophy' : 'trophy-outline';
    case 'focus':
      return active ? 'timer' : 'timer-outline';
    case 'notes':
      return active ? 'document-text' : 'document-text-outline';
    case 'insights':
      return active ? 'stats-chart' : 'stats-chart-outline';
    case 'settings':
      return active ? 'settings' : 'settings-outline';
  }
}

function isRouteActive(pathname: string, item: NavItem): boolean {
  if (item.key === 'overview') {
    return pathname === '/' || pathname === '/index' || pathname === '/(dashboard)';
  }
  return pathname.includes(item.key);
}

export function ResponsiveShell({
  title,
  subtitle,
  headerActions,
  children,
}: {
  title: string;
  subtitle?: string;
  headerActions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const router = useRouter();
  const { isDesktop, isMobile } = useResponsive();
  const user = useAuthStore((s) => s.user);
  const isDrawerOpen = useUiStore((s) => s.isDrawerOpen);
  const setDrawerOpen = useUiStore((s) => s.setDrawerOpen);
  const setQuickCaptureOpen = useUiStore((s) => s.setQuickCaptureOpen);

  const initials = useMemo(() => getInitials(user?.name ?? 'User'), [user?.name]);
  const frostedStyle = useMemo<ViewStyle | undefined>(
    () =>
      Platform.OS === 'web'
        ? ({
            backdropFilter: 'blur(20px)',
            WebkitBackdropFilter: 'blur(20px)',
          } as ViewStyle)
        : undefined,
    [],
  );

  const renderNavLinks = (onNavigate?: () => void) => (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.navList}>
      {NAV_ITEMS.map((item) => {
        const active = isRouteActive(pathname, item);
        return (
          <Pressable
            key={item.key}
            onPress={() => {
              onNavigate?.();
              router.push(item.href as never);
            }}
            accessibilityRole="button"
            accessibilityLabel={item.label}
            accessibilityState={{ selected: active }}
            style={({ pressed }) => [
              styles.navItem,
              {
                minHeight: minTouchTarget,
                borderRadius: theme.radii.md,
                borderColor: 'transparent',
                borderWidth: 1,
                backgroundColor: active
                  ? theme.colors.primarySoft
                  : pressed
                    ? theme.colors.surfaceMuted
                    : 'transparent',
                paddingHorizontal: theme.spacing.md,
              },
            ]}
          >
            <Ionicons
              name={iconNameForNav(item.icon, active)}
              size={19}
              color={active ? theme.colors.primary : theme.colors.textMuted}
            />
            <Text
              style={[
                theme.typography.label,
                {
                  color: active ? theme.colors.primary : theme.colors.textSecondary,
                },
              ]}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );

  const renderUserBadge = () =>
    user ? (
      <View
        style={[
          styles.userCard,
          {
            backgroundColor: theme.colors.surfaceMuted,
            borderRadius: theme.radii.lg,
            borderColor: 'transparent',
            padding: theme.spacing.md,
          },
        ]}
      >
        <View style={[styles.avatar, { backgroundColor: theme.colors.primary }]}>
          <Text style={[styles.avatarText, { color: theme.colors.primaryForeground }]}>
            {initials}
          </Text>
        </View>
        <View style={styles.userText}>
          <Text numberOfLines={1} style={[theme.typography.label, { color: theme.colors.text }]}>
            {user.name}
          </Text>
          <Text numberOfLines={1} style={[theme.typography.caption, { color: theme.colors.textMuted }]}>
            {user.email}
          </Text>
        </View>
      </View>
    ) : null;

  return (
    <View style={[styles.shell, { backgroundColor: theme.colors.background }]}>
      {isDesktop ? (
        <View
          style={[
            styles.sidebar,
            {
              backgroundColor: theme.colors.surface,
              borderRightColor: theme.colors.border,
              padding: theme.spacing.lg,
            },
          ]}
        >
          <View style={styles.brandRow}>
            <View
              style={[
                styles.brandMark,
                {
                  backgroundColor: theme.colors.primary,
                  borderColor: 'transparent',
                },
              ]}
            >
              <Ionicons name="sparkles" size={18} color={theme.colors.primaryForeground} />
            </View>
            <View>
              <Text style={[theme.typography.h3, { color: theme.colors.text }]}>
                Deadline Duck
              </Text>
              <Text style={[theme.typography.caption, { color: theme.colors.textMuted, fontWeight: '600' }]}>
                DAYFLOW
              </Text>
            </View>
          </View>

          <View style={styles.sidebarNav}>{renderNavLinks()}</View>

          {renderUserBadge()}
        </View>
      ) : null}

      <View style={styles.mainColumn}>
        <View
          style={[
            styles.topBar,
            {
              paddingTop: Math.max(insets.top, 12),
              paddingBottom: isMobile ? 8 : 12,
              paddingHorizontal: isMobile ? theme.spacing.lg : theme.spacing.xl,
              backgroundColor: isMobile
                ? 'transparent'
                : Platform.OS === 'web'
                  ? theme.colors.frostedSurface
                  : theme.colors.surface,
              borderBottomColor: isMobile ? 'transparent' : theme.colors.border,
              borderBottomWidth: isMobile ? 0 : 1,
            },
            !isMobile ? frostedStyle : undefined,
          ]}
        >
          <View style={styles.topBarLeft}>
            {!isDesktop ? (
              <Pressable
                onPress={() => setDrawerOpen(true)}
                accessibilityRole="button"
                accessibilityLabel="Open navigation menu"
                style={({ pressed }) => [
                  styles.menuBtn,
                  {
                    borderRadius: theme.radii.full,
                    borderColor: theme.colors.border,
                    backgroundColor: pressed ? theme.colors.secondary : theme.colors.surface,
                  },
                  theme.elevation('sm'),
                ]}
              >
                <Ionicons name="menu" size={20} color={theme.colors.text} />
              </Pressable>
            ) : null}

            <View style={styles.titleBlock}>
              <Text
                numberOfLines={1}
                style={[isMobile ? theme.typography.h1 : theme.typography.h2, { color: theme.colors.text }]}
              >
                {title}
              </Text>
              {subtitle ? (
                <Text
                  numberOfLines={1}
                  style={[theme.typography.caption, { color: theme.colors.textMuted }]}
                >
                  {subtitle}
                </Text>
              ) : null}
            </View>
          </View>

          <View style={styles.topBarRight}>
            {headerActions}
            {isMobile ? (
              <Pressable
                onPress={() => setQuickCaptureOpen(true)}
                accessibilityRole="button"
                accessibilityLabel="Quick Capture"
                style={({ pressed }) => [
                  styles.mobileAddBtn,
                  {
                    backgroundColor: pressed ? theme.colors.secondary : theme.colors.surface,
                    borderColor: theme.colors.border,
                  },
                  theme.elevation('sm'),
                ]}
              >
                <Ionicons name="add" size={21} color={theme.colors.text} />
              </Pressable>
            ) : (
              <Button
                label="Quick Capture"
                size="sm"
                leftIcon={<Ionicons name="add" size={16} color={theme.colors.primaryForeground} />}
                onPress={() => setQuickCaptureOpen(true)}
              />
            )}
          </View>
        </View>

        <ScrollView
          style={styles.scroll}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingHorizontal: isMobile ? theme.spacing.lg : theme.spacing.xl,
              paddingTop: isMobile ? 6 : theme.spacing.xl,
              paddingBottom: isMobile ? 128 + Math.max(insets.bottom, 0) : 36,
            },
          ]}
        >
          <View style={styles.maxWidthContainer}>{children}</View>
        </ScrollView>

        {!isDesktop ? (
          <View
            pointerEvents="box-none"
            style={[
              styles.dockContainer,
              { paddingBottom: Math.max(insets.bottom, 12) },
            ]}
          >
            <View
              accessibilityRole="tablist"
              style={[
                styles.bottomTabsDock,
                {
                  backgroundColor:
                    Platform.OS === 'web' ? theme.colors.frostedSurface : theme.colors.surface,
                  borderColor: theme.colors.border,
                },
                theme.elevation('lg'),
                frostedStyle,
              ]}
            >
              {PRIMARY_MOBILE_TABS.map((item) => {
                const active = isRouteActive(pathname, item);
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => router.push(item.href as never)}
                    accessibilityRole="tab"
                    accessibilityLabel={item.label}
                    accessibilityState={{ selected: active }}
                    style={({ pressed }) => [
                      active ? styles.bottomTabBtnActive : styles.bottomTabBtn,
                      {
                        backgroundColor: active ? theme.colors.primary : 'transparent',
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <Ionicons
                      name={iconNameForNav(item.icon, active)}
                      size={19}
                      color={active ? theme.colors.primaryForeground : theme.colors.textMuted}
                    />
                    {active ? (
                      <Text
                        numberOfLines={1}
                        style={[
                          theme.typography.caption,
                          {
                            color: theme.colors.primaryForeground,
                            fontSize: 12,
                            fontWeight: '600',
                          },
                        ]}
                      >
                        {item.label}
                      </Text>
                    ) : null}
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}
      </View>

      <Drawer
        visible={isDrawerOpen && !isDesktop}
        onClose={() => setDrawerOpen(false)}
        title="Deadline Duck"
      >
        <View style={styles.drawerInner}>
          <View style={{ flex: 1 }}>{renderNavLinks(() => setDrawerOpen(false))}</View>
          {renderUserBadge()}
        </View>
      </Drawer>

      <QuickCaptureModal />
    </View>
  );
}

const styles = StyleSheet.create({
  shell: {
    flex: 1,
    flexDirection: 'row',
  },
  sidebar: {
    width: 248,
    borderRightWidth: 1,
    justifyContent: 'space-between',
    gap: 16,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  brandMark: {
    width: 38,
    height: 38,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sidebarNav: {
    flex: 1,
  },
  drawerInner: {
    flex: 1,
    justifyContent: 'space-between',
    gap: 14,
  },
  navList: {
    gap: 4,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  userCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13,
  },
  userText: {
    flex: 1,
  },
  mainColumn: {
    flex: 1,
  },
  topBar: {
    borderBottomWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  topBarLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuBtn: {
    width: minTouchTarget,
    height: minTouchTarget,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: {
    flex: 1,
  },
  topBarRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  mobileAddBtn: {
    width: minTouchTarget,
    height: minTouchTarget,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  maxWidthContainer: {
    width: '100%',
    maxWidth: 1160,
    alignSelf: 'center',
    gap: 18,
  },
  dockContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 16,
    alignItems: 'center',
  },
  bottomTabsDock: {
    width: '100%',
    maxWidth: 420,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 6,
    paddingVertical: 6,
    gap: 4,
  },
  bottomTabBtn: {
    flex: 1,
    minHeight: minTouchTarget,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomTabBtnActive: {
    flexDirection: 'row',
    minHeight: minTouchTarget,
    paddingHorizontal: 14,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
});
