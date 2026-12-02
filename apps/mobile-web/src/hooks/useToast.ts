import { useUiStore } from '@/stores/uiStore';

export function useToast() {
  const showToast = useUiStore((s) => s.showToast);
  const dismissToast = useUiStore((s) => s.dismissToast);
  const toasts = useUiStore((s) => s.toasts);

  return {
    toasts,
    showToast,
    dismissToast,
  };
}
