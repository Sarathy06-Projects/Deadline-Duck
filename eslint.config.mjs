import js from '@eslint/js';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import expoFlatConfig from 'eslint-config-expo/flat.js';

export default tseslint.config(
  {
    ignores: [
      '**/node_modules/**',
      '**/dist/**',
      '**/.expo/**',
      '**/.vercel/**',
      '**/coverage/**',
      'apps/mobile-web/android/**',
      'apps/mobile-web/ios/**',
      'apps/mobile-web/metro.config.js',
      'apps/mobile-web/babel.config.js',
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['api/**/*.ts', 'packages/**/*.ts'],
    languageOptions: {
      globals: {
        ...globals.node,
      },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  ...expoFlatConfig.map((config) => ({
    ...config,
    files: ['apps/mobile-web/**/*.{ts,tsx}'],
  })),
  {
    files: ['**/*.cjs'],
    languageOptions: {
      sourceType: 'commonjs',
      globals: {
        ...globals.node,
      },
    },
    rules: {
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
  {
    files: ['apps/mobile-web/**/*.{ts,tsx}'],
    settings: {
      'import/resolver': {
        typescript: {
          project: ['./apps/mobile-web/tsconfig.json'],
        },
        node: true,
      },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
);
