import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@app/shared': path.resolve(import.meta.dirname, 'packages/shared/src/index.ts'),
      '@app/database': path.resolve(import.meta.dirname, 'packages/database/src/index.ts'),
    },
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: 'shared',
          include: ['packages/shared/tests/**/*.test.ts'],
          environment: 'node',
        },
      },
      {
        extends: true,
        test: {
          name: 'database',
          include: ['packages/database/tests/**/*.test.ts'],
          environment: 'node',
        },
      },
      {
        extends: true,
        test: {
          name: 'api',
          include: ['api/tests/**/*.test.ts'],
          environment: 'node',
        },
      },
      './apps/mobile-web/vitest.config.mts',
    ],
  },
});
