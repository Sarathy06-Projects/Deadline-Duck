import { create } from 'zustand';
import type { ThemePreference, ToastItem, ToastVariant } from '@/types';

interface UiState {
  themePreference: ThemePreference;
  isDrawerOpen: boolean;
  quickCaptureOpen: boolean;
  toasts: ToastItem[];
  setThemePreference: (preference: ThemePreference) => void;
  setDrawerOpen: (open: boolean) => void;
  toggleDrawer: () => void;
  setQuickCaptureOpen: (open: boolean) => void;
  showToast: (toast: {
    title: string;
    description?: string;
    variant?: ToastVariant;
    durationMs?: number;
  }) => string;
  dismissToast: (id: string) => void;
}

let toastSeq = 0;

export const useUiStore = create<UiState>((set) => ({
  themePreference: 'light',
  isDrawerOpen: false,
  quickCaptureOpen: false,
  toasts: [],
  setThemePreference: (themePreference) => set({ themePreference }),
  setDrawerOpen: (isDrawerOpen) => set({ isDrawerOpen }),
  toggleDrawer: () => set((state) => ({ isDrawerOpen: !state.isDrawerOpen })),
  setQuickCaptureOpen: (quickCaptureOpen) => set({ quickCaptureOpen }),
  showToast: ({ title, description, variant = 'info', durationMs = 4000 }) => {
    toastSeq += 1;
    const id = `toast-${Date.now()}-${toastSeq}`;
    set((state) => ({
      toasts: [...state.toasts.slice(-3), { id, title, description, variant, durationMs }],
    }));
    return id;
  },
  dismissToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((item) => item.id !== id),
    })),
}));
