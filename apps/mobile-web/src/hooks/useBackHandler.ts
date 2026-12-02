/**
 * Non-Android fallback for hardware back button interception.
 * Platform-specific Android implementation lives in `useBackHandler.android.ts`.
 */
export function useBackHandler(_handler: () => boolean, _enabled = true): void {
  // Web and non-Android platforms handle back navigation via browser history / Expo Router.
}
