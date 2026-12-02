import { Platform, type TextStyle, type ViewStyle } from 'react-native';

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 44,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  full: 9999,
} as const;

export const breakpoints = {
  mobile: 0,
  tablet: 768,
  desktop: 1024,
  wide: 1280,
} as const;

export const minTouchTarget = 44;

const appleFontFamily = Platform.select({
  web: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", "Helvetica Neue", system-ui, sans-serif',
  default: undefined,
});

const fontBase: Pick<TextStyle, 'fontFamily'> = appleFontFamily ? { fontFamily: appleFontFamily } : {};

export const typography = {
  display: {
    ...fontBase,
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '700' as const,
    letterSpacing: -0.6,
    fontVariant: ['tabular-nums'] as ('tabular-nums')[],
  },
  h1: { ...fontBase, fontSize: 24, lineHeight: 30, fontWeight: '700' as const, letterSpacing: -0.45 },
  h2: { ...fontBase, fontSize: 19, lineHeight: 24, fontWeight: '600' as const, letterSpacing: -0.3 },
  h3: { ...fontBase, fontSize: 16, lineHeight: 22, fontWeight: '600' as const, letterSpacing: -0.2 },
  body: { ...fontBase, fontSize: 15, lineHeight: 21, fontWeight: '400' as const, letterSpacing: -0.1 },
  bodySmall: { ...fontBase, fontSize: 13, lineHeight: 18, fontWeight: '400' as const },
  label: { ...fontBase, fontSize: 14, lineHeight: 19, fontWeight: '600' as const, letterSpacing: -0.1 },
  caption: {
    ...fontBase,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500' as const,
    fontVariant: ['tabular-nums'] as ('tabular-nums')[],
  },
} as const;

export interface ThemeColors {
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceMuted: string;
  frostedSurface: string;
  border: string;
  borderStrong: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  primaryHover: string;
  primarySoft: string;
  primaryForeground: string;
  secondary: string;
  secondaryForeground: string;
  success: string;
  successBg: string;
  warning: string;
  warningBg: string;
  danger: string;
  dangerBg: string;
  info: string;
  infoBg: string;
  gold: string;
  goldBg: string;
  cyan: string;
  cyanBg: string;
  pastelSky: string;
  pastelLavender: string;
  pastelPeach: string;
  pastelSage: string;
  overlay: string;
}

/** Calm Tactile Apple HIG + Pastel Card System — Light Mode (Default) */
export const lightColors: ThemeColors = {
  background: '#F6F6F4',
  surface: '#FFFFFF',
  surfaceElevated: '#FFFFFF',
  surfaceMuted: '#F1F0EC',
  frostedSurface: 'rgba(246, 246, 244, 0.90)',
  border: 'rgba(24, 24, 27, 0.08)',
  borderStrong: 'rgba(24, 24, 27, 0.16)',
  text: '#141416',
  textSecondary: '#4A4A50',
  textMuted: '#86868B',
  primary: '#18181B',
  primaryHover: '#27272A',
  primarySoft: 'rgba(24, 24, 27, 0.07)',
  primaryForeground: '#FFFFFF',
  secondary: '#EBEAE6',
  secondaryForeground: '#18181B',
  success: '#1D7A4C',
  successBg: '#E2F0E8',
  warning: '#B85D00',
  warningBg: '#F9ECE2',
  danger: '#D72B2B',
  dangerBg: '#FCEAEA',
  info: '#126482',
  infoBg: '#D4EDF5',
  gold: '#B45B1A',
  goldBg: '#F6E5E3',
  cyan: '#126482',
  cyanBg: '#D4EDF5',
  pastelSky: '#CFEAF2',
  pastelLavender: '#EBE6F6',
  pastelPeach: '#F6E5E3',
  pastelSage: '#E2EFE8',
  overlay: 'rgba(20, 20, 22, 0.34)',
};

/** Calm Tactile Apple HIG — Dark Mode */
export const darkColors: ThemeColors = {
  background: '#09090B',
  surface: '#161618',
  surfaceElevated: '#1F1F23',
  surfaceMuted: '#222226',
  frostedSurface: 'rgba(22, 22, 24, 0.90)',
  border: 'rgba(255, 255, 255, 0.10)',
  borderStrong: 'rgba(255, 255, 255, 0.20)',
  text: '#FAFAFA',
  textSecondary: '#D4D4D8',
  textMuted: '#8E8E93',
  primary: '#FAFAFA',
  primaryHover: '#E4E4E7',
  primarySoft: 'rgba(250, 250, 250, 0.10)',
  primaryForeground: '#111113',
  secondary: '#26262A',
  secondaryForeground: '#FAFAFA',
  success: '#4ADE80',
  successBg: 'rgba(74, 222, 128, 0.14)',
  warning: '#FBBF24',
  warningBg: 'rgba(251, 191, 36, 0.14)',
  danger: '#F87171',
  dangerBg: 'rgba(248, 113, 113, 0.15)',
  info: '#38BDF8',
  infoBg: 'rgba(56, 189, 248, 0.14)',
  gold: '#FBBF24',
  goldBg: 'rgba(251, 191, 36, 0.14)',
  cyan: '#67E8F9',
  cyanBg: 'rgba(103, 232, 249, 0.14)',
  pastelSky: '#163038',
  pastelLavender: '#252136',
  pastelPeach: '#332120',
  pastelSage: '#1B2E24',
  overlay: 'rgba(0, 0, 0, 0.68)',
};

export function createElevation(level: 'sm' | 'md' | 'lg', isDark: boolean): ViewStyle {
  if (Platform.OS === 'web') {
    const shadowColor = isDark ? 'rgba(0, 0, 0, 0.55)' : 'rgba(0, 0, 0, 0.045)';
    const strongShadow = isDark ? 'rgba(0, 0, 0, 0.72)' : 'rgba(0, 0, 0, 0.09)';
    if (level === 'sm') {
      return { boxShadow: `0px 1px 4px ${shadowColor}, 0px 4px 12px ${shadowColor}` } as ViewStyle;
    }
    if (level === 'md') {
      return { boxShadow: `0px 4px 14px ${shadowColor}, 0px 10px 26px ${strongShadow}` } as ViewStyle;
    }
    return { boxShadow: `0px 12px 36px ${strongShadow}` } as ViewStyle;
  }

  if (level === 'sm') return { elevation: 1 };
  if (level === 'md') return { elevation: 4 };
  return { elevation: 10 };
}
