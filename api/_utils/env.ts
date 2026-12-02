import { z } from 'zod';

const serverEnvSchema = z.object({
  DATABASE_URL: z.string().min(1).optional(),
  SESSION_SECRET: z.string().min(32, 'SESSION_SECRET must be at least 32 characters').optional(),
  APP_ENV: z.enum(['development', 'preview', 'production', 'test']).default('development'),
  CORS_ORIGIN: z.string().default('http://localhost:8081,http://localhost:3000'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  NODE_ENV: z.string().optional(),
});

export interface ServerEnv {
  DATABASE_URL?: string;
  SESSION_SECRET: string;
  APP_ENV: 'development' | 'preview' | 'production' | 'test';
  CORS_ORIGINS: string[];
  PORT: number;
  IS_SECURE_COOKIE: boolean;
}

const DEV_FALLBACK_SECRET =
  'local-development-only-fallback-session-secret-change-in-production-32chars';

let cachedEnv: ServerEnv | null = null;

export function getServerEnv(forceReload = false): ServerEnv {
  if (cachedEnv && !forceReload) {
    return cachedEnv;
  }

  const parsed = serverEnvSchema.safeParse({
    DATABASE_URL: process.env.DATABASE_URL,
    SESSION_SECRET: process.env.SESSION_SECRET,
    APP_ENV: process.env.APP_ENV ?? (process.env.NODE_ENV === 'test' ? 'test' : 'development'),
    CORS_ORIGIN: process.env.CORS_ORIGIN,
    PORT: process.env.PORT,
    NODE_ENV: process.env.NODE_ENV,
  });

  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`Invalid server environment configuration: ${issues}`);
  }

  const data = parsed.data;
  const isProdLike = data.APP_ENV === 'production' || data.APP_ENV === 'preview';

  if (isProdLike && !data.SESSION_SECRET) {
    throw new Error('SESSION_SECRET is required in preview and production environments.');
  }

  if (isProdLike && !data.DATABASE_URL) {
    throw new Error('DATABASE_URL is required in preview and production environments.');
  }

  const sessionSecret = data.SESSION_SECRET ?? DEV_FALLBACK_SECRET;
  const corsOrigins = data.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  cachedEnv = {
    DATABASE_URL: data.DATABASE_URL,
    SESSION_SECRET: sessionSecret,
    APP_ENV: data.APP_ENV,
    CORS_ORIGINS: corsOrigins,
    PORT: data.PORT,
    IS_SECURE_COOKIE: isProdLike,
  };

  return cachedEnv;
}

export function resetServerEnvCache(): void {
  cachedEnv = null;
}
