import { useEffect } from 'react';
import { BackHandler } from 'react-native';

/**
 * Registers an Android hardware back-button listener using the modern
 * subscription `.remove()` cleanup API.
 */
export function useBackHandler(handler: () => boolean, enabled = true): void {
  useEffect(() => {
    if (!enabled) {
      return;
    }
    const subscription = BackHandler.addEventListener('hardwareBackPress', handler);
    return () => {
      subscription.remove();
    };
  }, [handler, enabled]);
}
