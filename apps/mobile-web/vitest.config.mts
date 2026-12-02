import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      { find: '@', replacement: path.resolve(import.meta.dirname, 'src') },
      {
        find: '@app/shared',
        replacement: path.resolve(import.meta.dirname, '../../packages/shared/src/index.ts'),
      },
      {
        find: /^react-native$/,
        replacement: path.resolve(import.meta.dirname, 'tests/mocks/react-native.cjs'),
      },
    ],
  },
  define: {
    __DEV__: true,
  },
  test: {
    name: 'mobile-web',
    globals: true,
    environment: 'jsdom',
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    setupFiles: ['./tests/setup.ts'],
    server: {
      deps: {
        inline: [/@testing-library/, /expo/],
      },
    },
  },
});
