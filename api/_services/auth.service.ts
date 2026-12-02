import { and, count, desc, eq, gt, isNull } from 'drizzle-orm';
import { getDb, sessions, users, userStats, withTransaction } from '@app/database';
import {
  CLIENT_PLATFORMS,
  SESSION_TTL_MS,
  type AuthPayload,
  type ClientPlatform,
  type PaginationMeta,
  type SessionInfo,
} from '@app/shared';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthorizedError,
} from '../_middleware/errorHandler.js';
import { toPublicUser } from '../_middleware/auth.js';
import { getServerEnv } from '../_utils/env.js';
import { hashPassword, runDummyPasswordCheck, verifyPassword } from '../_utils/password.js';
import { generateRawToken, hashSessionToken, signSessionToken } from '../_utils/token.js';

export interface SessionClientMetadata {
  platform: ClientPlatform;
  userAgent: string | null;
  ipAddress: string | null;
}

export function normalizeClientPlatform(headerValue: string | undefined): ClientPlatform {
  const normalized = headerValue?.trim().toLowerCase();
  if (normalized && (CLIENT_PLATFORMS as readonly string[]).includes(normalized)) {
    return normalized as ClientPlatform;
  }
  return 'web';
}

function toSessionInfo(
  row: typeof sessions.$inferSelect,
  currentSessionId?: string,
): SessionInfo {
  return {
    id: row.id,
    platform: normalizeClientPlatform(row.platform),
    userAgent: row.userAgent,
    expiresAt: row.expiresAt.toISOString(),
    createdAt: row.createdAt.toISOString(),
    ...(currentSessionId ? { isCurrent: row.id === currentSessionId } : {}),
  };
}

function isUniqueConstraintError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: string }).code;
  if (code === '23505') return true;
  const cause = (err as { cause?: unknown }).cause;
  return isUniqueConstraintError(cause);
}

export async function registerUser(input: {
  name: string;
  email: string;
  password: string;
  client: SessionClientMetadata;
}): Promise<{ payload: AuthPayload; signedToken: string; expiresAt: Date }> {
  const db = getDb();
  const normalizedEmail = input.email.trim().toLowerCase();

  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);

  if (existing.length > 0) {
    throw new ConflictError('An account with this email already exists');
  }

  const passwordHash = await hashPassword(input.password);
  const rawToken = generateRawToken();
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  const env = getServerEnv();
  const signedToken = signSessionToken(rawToken, env.SESSION_SECRET);

  try {
    const result = await withTransaction(async (tx) => {
      const [createdUser] = await tx
        .insert(users)
        .values({
          name: input.name.trim(),
          email: normalizedEmail,
          passwordHash,
          role: 'user',
          isActive: true,
        })
        .returning();

      if (!createdUser) {
        throw new Error('Failed to create user record');
      }

      const [createdSession] = await tx
        .insert(sessions)
        .values({
          userId: createdUser.id,
          tokenHash,
          platform: input.client.platform,
          userAgent: input.client.userAgent?.slice(0, 512) ?? null,
          ipAddress: input.client.ipAddress?.slice(0, 64) ?? null,
          expiresAt,
        })
        .returning();

      if (!createdSession) {
        throw new Error('Failed to create session record');
      }

      await tx.insert(userStats).values({
        userId: createdUser.id,
        xp: 0,
        currentStreak: 0,
        longestStreak: 0,
      });

      return { createdUser, createdSession };
    });

    const isNativeClient = input.client.platform !== 'web';
    return {
      payload: {
        user: toPublicUser(result.createdUser),
        session: toSessionInfo(result.createdSession, result.createdSession.id),
        ...(isNativeClient ? { accessToken: signedToken } : {}),
      },
      signedToken,
      expiresAt,
    };
  } catch (err) {
    if (isUniqueConstraintError(err)) {
      throw new ConflictError('An account with this email already exists');
    }
    throw err;
  }
}

export async function loginUser(input: {
  email: string;
  password: string;
  client: SessionClientMetadata;
}): Promise<{ payload: AuthPayload; signedToken: string; expiresAt: Date }> {
  const db = getDb();
  const normalizedEmail = input.email.trim().toLowerCase();

  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);

  if (!user) {
    await runDummyPasswordCheck(input.password);
    throw new UnauthorizedError('Invalid email or password');
  }

  const passwordValid = await verifyPassword(input.password, user.passwordHash);
  if (!passwordValid) {
    throw new UnauthorizedError('Invalid email or password');
  }

  if (!user.isActive) {
    throw new ForbiddenError('Account is deactivated');
  }

  const rawToken = generateRawToken();
  const tokenHash = hashSessionToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  const env = getServerEnv();
  const signedToken = signSessionToken(rawToken, env.SESSION_SECRET);

  const [createdSession] = await db
    .insert(sessions)
    .values({
      userId: user.id,
      tokenHash,
      platform: input.client.platform,
      userAgent: input.client.userAgent?.slice(0, 512) ?? null,
      ipAddress: input.client.ipAddress?.slice(0, 64) ?? null,
      expiresAt,
    })
    .returning();

  if (!createdSession) {
    throw new Error('Failed to create session record');
  }

  const isNativeClient = input.client.platform !== 'web';
  return {
    payload: {
      user: toPublicUser(user),
      session: toSessionInfo(createdSession, createdSession.id),
      ...(isNativeClient ? { accessToken: signedToken } : {}),
    },
    signedToken,
    expiresAt,
  };
}

export async function revokeSessionById(sessionId: string, userId: string): Promise<void> {
  const db = getDb();
  const now = new Date();

  const updated = await db
    .update(sessions)
    .set({ revokedAt: now, updatedAt: now })
    .where(
      and(
        eq(sessions.id, sessionId),
        eq(sessions.userId, userId),
        isNull(sessions.revokedAt),
      ),
    )
    .returning({ id: sessions.id });

  if (updated.length === 0) {
    throw new NotFoundError('Session not found or already revoked');
  }
}

export async function listActiveSessions(input: {
  userId: string;
  currentSessionId: string;
  page: number;
  limit: number;
}): Promise<{ items: SessionInfo[]; pagination: PaginationMeta }> {
  const db = getDb();
  const now = new Date();
  const offset = (input.page - 1) * input.limit;

  const condition = and(
    eq(sessions.userId, input.userId),
    isNull(sessions.revokedAt),
    gt(sessions.expiresAt, now),
  );

  const [countResult, rows] = await Promise.all([
    db.select({ total: count() }).from(sessions).where(condition),
    db
      .select()
      .from(sessions)
      .where(condition)
      .orderBy(desc(sessions.createdAt))
      .limit(input.limit)
      .offset(offset),
  ]);

  const total = Number(countResult[0]?.total ?? 0);
  const totalPages = Math.max(1, Math.ceil(total / input.limit));

  return {
    items: rows.map((row) => toSessionInfo(row, input.currentSessionId)),
    pagination: {
      page: input.page,
      limit: input.limit,
      total,
      totalPages,
      hasNextPage: input.page < totalPages,
      hasPreviousPage: input.page > 1,
    },
  };
}
