import Module from 'node:module';
import path from 'node:path';
import React from 'react';
import { vi } from 'vitest';

const rnMockPath = path.resolve(import.meta.dirname, 'mocks/react-native.cjs');
const originalResolveFilename = (
  Module as unknown as {
    _resolveFilename: (request: string, parent: unknown, isMain: boolean, options: unknown) => string;
  }
)._resolveFilename;

(
  Module as unknown as {
    _resolveFilename: (request: string, parent: unknown, isMain: boolean, options: unknown) => string;
  }
)._resolveFilename = function patchedResolve(request, parent, isMain, options) {
  if (request === 'react-native') {
    return rnMockPath;
  }
  return originalResolveFilename.call(this, request, parent, isMain, options);
};

vi.mock('react-native', async () => {
  return await import('./mocks/react-native.cjs');
});

// Mock Reanimated cleanly for jsdom component tests
vi.mock('react-native-reanimated', () => {
  const View = React.forwardRef<unknown, Record<string, unknown>>(function ReanimatedView(
    props,
    ref,
  ) {
    return React.createElement('View', { ...props, ref });
  });
  return {
    default: {
      View,
      createAnimatedComponent: (Comp: React.ComponentType<Record<string, unknown>>) => Comp,
    },
    useSharedValue: (initial: unknown) => {
      let current = initial;
      return {
        get value() {
          return current;
        },
        set value(next: unknown) {
          current = next;
        },
        get: () => current,
        set: (next: unknown) => {
          current = next;
        },
      };
    },
    useAnimatedStyle: (fn: () => Record<string, unknown>) => fn(),
    withTiming: (val: unknown) => val,
    FadeIn: { duration: () => ({}) },
    FadeInDown: { duration: () => ({}) },
    FadeOutUp: { duration: () => ({}) },
    ZoomIn: { duration: () => ({}) },
    SlideInLeft: { duration: () => ({}) },
    SlideInRight: { duration: () => ({}) },
    SlideInDown: { duration: () => ({}) },
    SlideOutDown: { duration: () => ({}) },
  };
});

vi.mock('@expo/vector-icons', () => ({
  Ionicons: ({ name }: { name: string }) => React.createElement('Text', null, name),
}));

vi.mock('expo-system-ui', () => ({
  setBackgroundColorAsync: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('expo-secure-store', () => ({
  WHEN_UNLOCKED_THIS_DEVICE_ONLY: 1,
  getItemAsync: vi.fn().mockResolvedValue(null),
  setItemAsync: vi.fn().mockResolvedValue(undefined),
  deleteItemAsync: vi.fn().mockResolvedValue(undefined),
}));

vi.mock('react-native-safe-area-context', () => ({
  SafeAreaProvider: ({ children }: { children: React.ReactNode }) => children,
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

vi.mock('expo-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
  }),
  usePathname: () => '/(dashboard)',
  Link: ({ children }: { children: React.ReactNode }) => children,
  Redirect: ({ href }: { href: string }) => React.createElement('Text', null, `Redirect:${href}`),
}));
