import { and, eq, gt, isNull } from 'drizzle-orm';
import type { MiddlewareHandler } from 'hono';
import { getDb, sessions, users } from '@app/database';
import type { UserPublic, UserRole } from '@app/shared';
import { getSessionCookie } from '../_utils/cookies.js';
import { getServerEnv } from '../_utils/env.js';
import { hashSessionToken, verifySignedSessionToken } from '../_utils/token.js';
import { ForbiddenError, UnauthorizedError } from './errorHandler.js';

export interface AuthenticatedSession {
  id: string;
  userId: string;
  platform: string;
  userAgent: string | null;
  expiresAt: Date;
  createdAt: Date;
}

export interface AppVariables {
  requestId: string;
  authUser: UserPublic;
  authSession: AuthenticatedSession;
}

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function verifyCookieOrigin(c: Parameters<MiddlewareHandler>[0]): void {
  if (!MUTATING_METHODS.has(c.req.method)) {
    return;
  }

  const origin = c.req.header('origin');
  const referer = c.req.header('referer');
  const env = getServerEnv();

  // If browser sends an Origin header, enforce allowlist match for cookie-authenticated mutations.
  if (origin) {
    if (!env.CORS_ORIGINS.includes(origin)) {
      throw new ForbiddenError('Origin not permitted for cookie-authenticated request');
    }
    return;
  }

  if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      if (!env.CORS_ORIGINS.includes(refOrigin)) {
        throw new ForbiddenError('Referer origin not permitted');
      }
      return;
    } catch (err) {
      if (err instanceof ForbiddenError) throw err;
      throw new ForbiddenError('Invalid referer header');
    }
  }

  // Require an explicit non-simple header when Origin/Referer are absent on cookie mutations
  // (simple HTML forms cannot set X-Requested-With or X-Client-Platform).
  const hasCustomHeader =
    Boolean(c.req.header('x-requested-with')) || Boolean(c.req.header('x-client-platform'));
  if (!hasCustomHeader && env.APP_ENV !== 'test') {
    throw new ForbiddenError('Missing CSRF verification header');
  }
}

function extractToken(c: Parameters<MiddlewareHandler>[0]): {
  token: string;
  source: 'bearer' | 'cookie';
} | null {
  const authHeader = c.req.header('authorization');
  if (authHeader) {
    const match = /^Bearer\s+(\S+)$/i.exec(authHeader.trim());
    if (match?.[1]) {
      return { token: match[1], source: 'bearer' };
    }
    return null;
  }

  const cookieToken = getSessionCookie(c);
  if (cookieToken) {
    return { token: cookieToken, source: 'cookie' };
  }

  return null;
}

export function toPublicUser(row: typeof users.$inferSelect): UserPublic {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    isActive: row.isActive,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export const requireAuth: MiddlewareHandler<{ Variables: AppVariables }> = async (c, next) => {
  const extracted = extractToken(c);
  if (!extracted) {
    throw new UnauthorizedError('Authentication required');
  }

  if (extracted.source === 'cookie') {
    verifyCookieOrigin(c);
  }

  const env = getServerEnv();
  const rawToken = verifySignedSessionToken(extracted.token, env.SESSION_SECRET);
  if (!rawToken) {
    throw new UnauthorizedError('Invalid or malformed session token');
  }

  const tokenHash = hashSessionToken(rawToken);
  const db = getDb();
  const now = new Date();

  const rows = await db
    .select({
      session: sessions,
      user: users,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(
      and(
        eq(sessions.tokenHash, tokenHash),
        isNull(sessions.revokedAt),
        gt(sessions.expiresAt, now),
      ),
    )
    .limit(1);

  const match = rows[0];
  if (!match) {
    throw new UnauthorizedError('Session expired or revoked');
  }

  if (!match.user.isActive) {
    throw new ForbiddenError('Account is deactivated');
  }

  c.set('authUser', toPublicUser(match.user));
  c.set('authSession', {
    id: match.session.id,
    userId: match.session.userId,
    platform: match.session.platform,
    userAgent: match.session.userAgent,
    expiresAt: match.session.expiresAt,
    createdAt: match.session.createdAt,
  });

  await next();
};

export function requireRole(
  ...allowedRoles: UserRole[]
): MiddlewareHandler<{ Variables: AppVariables }> {
  return async (c, next) => {
    const authUser = c.get('authUser');
    if (!authUser) {
      throw new UnauthorizedError('Authentication required');
    }

    if (!allowedRoles.includes(authUser.role)) {
      throw new ForbiddenError('Insufficient permissions for this resource');
    }

    await next();
  };
}
