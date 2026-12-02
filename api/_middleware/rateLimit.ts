import type { MiddlewareHandler } from 'hono';
import { getServerEnv } from '../_utils/env.js';
import { RateLimitedError } from './errorHandler.js';

interface RateLimitOptions {
  windowMs: number;
  max: number;
  keyPrefix: string;
}

interface BucketEntry {
  timestamps: number[];
}

const MAX_STORE_SIZE = 5_000;
const store = new Map<string, BucketEntry>();

function getClientIp(headers: { get: (name: string) => string | undefined }): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  return headers.get('x-real-ip')?.trim() ?? 'local';
}

function pruneExpired(now: number, windowMs: number): void {
  if (store.size < MAX_STORE_SIZE) return;
  for (const [key, entry] of store.entries()) {
    const recent = entry.timestamps.filter((t) => now - t < windowMs);
    if (recent.length === 0) {
      store.delete(key);
    } else {
      entry.timestamps = recent;
    }
  }
}

/**
 * Sliding-window per-isolate rate limiter.
 * Zero external infrastructure cost (no Redis required).
 * In multi-instance serverless deployments, each warm isolate maintains its own window;
 * document and upgrade to an edge/distributed store if global strict quotas are required.
 */
export function rateLimit(options: RateLimitOptions): MiddlewareHandler {
  return async (c, next) => {
    const env = getServerEnv();
    if (env.APP_ENV === 'test' && c.req.header('x-enable-rate-limit') !== 'true') {
      return next();
    }

    const now = Date.now();
    pruneExpired(now, options.windowMs);

    const ip = getClientIp({
      get: (name) => c.req.header(name),
    });
    const key = `${options.keyPrefix}:${ip}`;
    const entry = store.get(key) ?? { timestamps: [] };
    entry.timestamps = entry.timestamps.filter((t) => now - t < options.windowMs);

    const remainingBefore = Math.max(0, options.max - entry.timestamps.length);
    const oldest = entry.timestamps[0] ?? now;
    const resetSeconds = Math.ceil((oldest + options.windowMs - now) / 1000);

    c.header('X-RateLimit-Limit', String(options.max));
    c.header('X-RateLimit-Reset', String(Math.max(1, resetSeconds)));

    if (entry.timestamps.length >= options.max) {
      c.header('X-RateLimit-Remaining', '0');
      c.header('Retry-After', String(Math.max(1, resetSeconds)));
      store.set(key, entry);
      throw new RateLimitedError();
    }

    entry.timestamps.push(now);
    store.set(key, entry);
    c.header('X-RateLimit-Remaining', String(Math.max(0, remainingBefore - 1)));

    return next();
  };
}

export function clearRateLimitStore(): void {
  store.clear();
}
