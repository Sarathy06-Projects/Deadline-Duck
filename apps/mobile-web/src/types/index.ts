export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedThemeMode = 'light' | 'dark';

export type ToastVariant = 'success' | 'info' | 'warning' | 'error';

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
  durationMs?: number;
}

export type NavIconKey =
  | 'overview'
  | 'planner'
  | 'tasks'
  | 'habits'
  | 'goals'
  | 'focus'
  | 'notes'
  | 'insights'
  | 'settings';

export interface NavItem {
  key: string;
  label: string;
  href: string;
  icon: NavIconKey;
  primaryTab?: boolean;
}
