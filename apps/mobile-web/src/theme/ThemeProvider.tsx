import React, { createContext, useContext, useEffect, useMemo } from 'react';
import { Platform, useColorScheme } from 'react-native';
import * as SystemUI from 'expo-system-ui';
import { useUiStore } from '@/stores/uiStore';
import type { ResolvedThemeMode } from '@/types';
import {
  createElevation,
  darkColors,
  lightColors,
  radii,
  spacing,
  typography,
  type ThemeColors,
} from './tokens';

export interface AppTheme {
  mode: ResolvedThemeMode;
  isDark: boolean;
  colors: ThemeColors;
  spacing: typeof spacing;
  radii: typeof radii;
  typography: typeof typography;
  elevation: (level: 'sm' | 'md' | 'lg') => ReturnType<typeof createElevation>;
}

const ThemeContext = createContext<AppTheme | null>(null);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const systemScheme = useColorScheme();
  const preference = useUiStore((s) => s.themePreference);

  const mode: ResolvedThemeMode =
    preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;
  const isDark = mode === 'dark';

  useEffect(() => {
    const bg = isDark ? darkColors.background : lightColors.background;
    if (Platform.OS !== 'web') {
      SystemUI.setBackgroundColorAsync(bg).catch(() => undefined);
    } else if (typeof document !== 'undefined') {
      document.documentElement.style.colorScheme = mode;
      document.body.style.backgroundColor = bg;
    }
  }, [isDark, mode]);

  const value = useMemo<AppTheme>(
    () => ({
      mode,
      isDark,
      colors: isDark ? darkColors : lightColors,
      spacing,
      radii,
      typography,
      elevation: (level) => createElevation(level, isDark),
    }),
    [mode, isDark],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): AppTheme {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside ThemeProvider');
  }
  return ctx;
}
