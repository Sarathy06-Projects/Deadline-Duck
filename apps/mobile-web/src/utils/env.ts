import { Platform } from 'react-native';

export type AppEnvironment = 'development' | 'preview' | 'production';

export function getAppEnvironment(): AppEnvironment {
  const raw = process.env.EXPO_PUBLIC_APP_ENV?.trim().toLowerCase();
  if (raw === 'production' || raw === 'preview') {
    return raw;
  }
  return 'development';
}

/**
 * Resolves the API base URL without ever reading private server secrets.
 * - On Web in production/preview: defaults to same-origin ('') when unset so `/api/*` routes cleanly on Vercel.
 * - On Web in development: defaults to `http://localhost:3000`.
 * - On Android in development: defaults to `http://10.0.2.2:3000` (Android Emulator loopback to host machine).
 */
export function getApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_BASE_URL?.trim();
  if (configured && configured.length > 0) {
    return configured.replace(/\/+$/, '');
  }

  const env = getAppEnvironment();
  if (Platform.OS === 'web') {
    if (env === 'production' || env === 'preview') {
      return '';
    }
    return 'http://localhost:3000';
  }

  if (Platform.OS === 'android' && env === 'development') {
    return 'http://10.0.2.2:3000';
  }

  return 'http://localhost:3000';
}
