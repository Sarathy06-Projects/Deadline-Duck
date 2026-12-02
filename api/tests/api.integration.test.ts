import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { UserRole } from '@app/shared';
import { resetServerEnvCache } from '../_utils/env.js';
import { clearRateLimitStore } from '../_middleware/rateLimit.js';
import { hashPassword } from '../_utils/password.js';
import { hashSessionToken } from '../_utils/token.js';

interface MemoryUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface MemorySession {
  id: string;
  userId: string;
  tokenHash: string;
  platform: string;
  userAgent: string | null;
  ipAddress: string | null;
  expiresAt: Date;
  revokedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const memState = vi.hoisted(() => ({
  users: [] as MemoryUser[],
  sessions: [] as MemorySession[],
  seq: 0,
}));

vi.mock('@app/database', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@app/database')>();

  // Lightweight in-memory query mock matching Drizzle usage in auth/user services & auth middleware
  function makeUuid() {
    memState.seq += 1;
    const hex = memState.seq.toString(16).padStart(12, '0');
    return `00000000-0000-4000-8000-${hex}`;
  }

  function extractFilters(node: unknown, out: Array<{ col?: string; val?: unknown }> = []) {
    if (!node || typeof node !== 'object') return out;
    const obj = node as { queryChunks?: unknown[]; name?: string; value?: unknown };
    if (Array.isArray(obj.queryChunks)) {
      const chunks = obj.queryChunks;
      // Find column + param pairs inside Drizzle SQL chunks
      for (let i = 0; i < chunks.length; i += 1) {
        const chunk = chunks[i] as { name?: string; value?: unknown; queryChunks?: unknown[] };
        if (chunk?.queryChunks) {
          extractFilters(chunk, out);
        } else if (chunk && typeof chunk.name === 'string') {
          const next = chunks[i + 2] as { value?: unknown } | undefined;
          if (next && 'value' in next) {
            out.push({ col: chunk.name, val: next.value });
          } else {
            out.push({ col: chunk.name });
          }
        }
      }
    }
    return out;
  }

  function buildQueryMock() {
    const dbMock = {
      select: (projection?: Record<string, unknown>) => ({
        from: (table: unknown) => {
          const isUsers = table === actual.users;
          const isSessions = table === actual.sessions;
          let joinedUsers = false;
          let whereClause: unknown;
          let limitCount = Number.POSITIVE_INFINITY;
          let offsetCount = 0;

          const chain = {
            innerJoin: () => {
              joinedUsers = true;
              return chain;
            },
            where: (clause: unknown) => {
              whereClause = clause;
              return chain;
            },
            orderBy: () => chain,
            limit: (n: number) => {
              limitCount = n;
              return chain;
            },
            offset: (n: number) => {
              offsetCount = n;
              return chain;
            },
            then: (resolve: (val: unknown) => void, reject?: (err: unknown) => void) => {
              Promise.resolve()
                .then(() => {
                  const filters = extractFilters(whereClause);
                  if (isSessions && joinedUsers) {
                    const tokenFilter = filters.find((f) => f.col === 'token_hash')?.val;
                    const now = new Date();
                    const matched = memState.sessions
                      .filter(
                        (s) =>
                          s.tokenHash === tokenFilter &&
                          s.revokedAt === null &&
                          s.expiresAt > now,
                      )
                      .map((s) => ({
                        session: s,
                        user: memState.users.find((u) => u.id === s.userId)!,
                      }))
                      .filter((r) => Boolean(r.user))
                      .slice(0, limitCount);
                    return matched;
                  }

                  if (isUsers) {
                    let rows = [...memState.users];
                    const emailEq = filters.find((f) => f.col === 'email' && typeof f.val === 'string');
                    const idEq = filters.find((f) => f.col === 'id' && typeof f.val === 'string');
                    if (emailEq && !filters.some((f) => f.col === 'id')) {
                      rows = rows.filter((u) => u.email === emailEq.val);
                    } else if (emailEq && idEq) {
                      rows = rows.filter((u) => u.email === emailEq.val && u.id !== idEq.val);
                    } else if (idEq) {
                      rows = rows.filter((u) => u.id === idEq.val);
                    }

                    if (projection && 'total' in projection) {
                      return [{ total: rows.length }];
                    }
                    return rows.slice(offsetCount, offsetCount + limitCount);
                  }

                  if (isSessions) {
                    const userIdEq = filters.find((f) => f.col === 'user_id')?.val;
                    const now = new Date();
                    const rows = memState.sessions.filter(
                      (s) =>
                        (!userIdEq || s.userId === userIdEq) &&
                        s.revokedAt === null &&
                        s.expiresAt > now,
                    );
                    if (projection && 'total' in projection) {
                      return [{ total: rows.length }];
                    }
                    return rows.slice(offsetCount, offsetCount + limitCount);
                  }

                  return [];
                })
                .then(resolve, reject);
            },
          };
          return chain;
        },
      }),
      insert: (table: unknown) => ({
        values: (vals: Record<string, unknown>) => ({
          returning: async () => {
            const now = new Date();
            if (table === actual.users) {
              const user: MemoryUser = {
                id: makeUuid(),
                name: String(vals.name),
                email: String(vals.email),
                passwordHash: String(vals.passwordHash),
                role: (vals.role as UserRole) ?? 'user',
                isActive: vals.isActive !== false,
                createdAt: now,
                updatedAt: now,
              };
              memState.users.push(user);
              return [user];
            }
            const session: MemorySession = {
              id: makeUuid(),
              userId: String(vals.userId),
              tokenHash: String(vals.tokenHash),
              platform: String(vals.platform ?? 'web'),
              userAgent: (vals.userAgent as string | null) ?? null,
              ipAddress: (vals.ipAddress as string | null) ?? null,
              expiresAt: vals.expiresAt as Date,
              revokedAt: null,
              createdAt: now,
              updatedAt: now,
            };
            memState.sessions.push(session);
            return [session];
          },
        }),
      }),
      update: (table: unknown) => ({
        set: (updates: Record<string, unknown>) => ({
          where: (clause: unknown) => ({
            returning: async () => {
              const filters = extractFilters(clause);
              if (table === actual.sessions) {
                const sessionId = filters.find((f) => f.col === 'id')?.val;
                const userId = filters.find((f) => f.col === 'user_id')?.val;
                const target = memState.sessions.find(
                  (s) => s.id === sessionId && s.userId === userId && s.revokedAt === null,
                );
                if (!target) return [];
                Object.assign(target, updates);
                return [{ id: target.id }];
              }
              if (table === actual.users) {
                const userId = filters.find((f) => f.col === 'id')?.val;
                const target = memState.users.find((u) => u.id === userId);
                if (!target) return [];
                Object.assign(target, updates);
                return [target];
              }
              return [];
            },
          }),
        }),
      }),
    };
    return dbMock;
  }

  return {
    ...actual,
    getDb: () => buildQueryMock(),
    withTransaction: async <T>(fn: (tx: unknown) => Promise<T>) => fn(buildQueryMock()),
    checkDatabaseHealth: async () => ({ connected: true, latencyMs: 2 }),
  };
});

import app from '../_app.js';

describe('API integration & security suite', () => {
  beforeEach(() => {
    process.env.APP_ENV = 'test';
    process.env.SESSION_SECRET = 'integration-test-session-secret-at-least-32-chars';
    process.env.CORS_ORIGIN = 'http://localhost:8081';
    resetServerEnvCache();
    clearRateLimitStore();
    memState.users = [];
    memState.sessions = [];
    memState.seq = 0;
  });

  it('returns health status with security headers and request ID', async () => {
    const res = await app.request('/api/health');
    expect(res.status).toBe(200);
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('x-frame-options')).toBe('DENY');
    expect(res.headers.get('x-request-id')).toBeTruthy();

    const body = (await res.json()) as {
      success: boolean;
      data: { status: string; database: { connected: boolean } };
    };
    expect(body.success).toBe(true);
    expect(body.data.status).toBe('ok');
    expect(body.data.database.connected).toBe(true);
  });

  it('registers a web user with HttpOnly cookie and strips sensitive fields', async () => {
    const res = await app.request('/api/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Client-Platform': 'web',
      },
      body: JSON.stringify({
        name: 'Web User',
        email: 'WebUser@Example.com',
        password: 'Password123',
        role: 'admin', // Must be ignored by server!
      }),
    });

    expect(res.status).toBe(201);
    const setCookie = res.headers.get('set-cookie') ?? '';
    expect(setCookie).toContain('dd_session=');
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('SameSite=Lax');

    const json = (await res.json()) as {
      success: boolean;
      data: {
        user: { email: string; role: string; passwordHash?: string };
        accessToken?: string;
      };
    };

    expect(json.success).toBe(true);
    expect(json.data.user.email).toBe('webuser@example.com');
    expect(json.data.user.role).toBe('user');
    expect(json.data.user.passwordHash).toBeUndefined();
    expect(json.data.accessToken).toBeUndefined();
  });

  it('returns bearer token for Android native client and persists token hash only', async () => {
    const res = await app.request('/api/auth/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Client-Platform': 'android',
      },
      body: JSON.stringify({
        name: 'Android User',
        email: 'android@example.com',
        password: 'Password123',
      }),
    });

    expect(res.status).toBe(201);
    const json = (await res.json()) as {
      success: boolean;
      data: { accessToken?: string; session: { id: string; platform: string } };
    };

    expect(json.data.session.platform).toBe('android');
    expect(json.data.accessToken).toBeTruthy();

    const storedSession = memState.sessions[0]!;
    expect(storedSession.tokenHash).not.toBe(json.data.accessToken);
    const rawPart = json.data.accessToken!.split('.')[0]!;
    expect(storedSession.tokenHash).toBe(hashSessionToken(rawPart));

    // Authenticate with Bearer token
    const meRes = await app.request('/api/auth/me', {
      headers: {
        Authorization: `Bearer ${json.data.accessToken}`,
      },
    });
    expect(meRes.status).toBe(200);
  });

  it('rejects unauthenticated, tampered, and cross-origin cookie requests', async () => {
    const unauth = await app.request('/api/users/me');
    expect(unauth.status).toBe(401);

    const forged = await app.request('/api/auth/me', {
      headers: {
        Authorization: 'Bearer forgedtokenvaluewithlongenoughlength.invalidsig',
      },
    });
    expect(forged.status).toBe(401);

    const reg = await app.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Client-Platform': 'web' },
      body: JSON.stringify({
        name: 'Cookie User',
        email: 'cookie@example.com',
        password: 'Password123',
      }),
    });
    const cookieHeader = reg.headers.get('set-cookie')!.split(';')[0]!;

    const csrfRes = await app.request('/api/users/me', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Cookie: cookieHeader,
        Origin: 'https://evil.example.com',
      },
      body: JSON.stringify({ name: 'Hijacked' }),
    });
    expect(csrfRes.status).toBe(403);
  });

  it('enforces RBAC on GET /api/users and allows profile updates + session revocation', async () => {
    const adminHash = await hashPassword('AdminPass123');
    memState.users.push({
      id: '00000000-0000-4000-8000-000000000999',
      name: 'Admin Owner',
      email: 'admin@example.com',
      passwordHash: adminHash,
      role: 'admin',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // Regular user cannot list all users
    const userReg = await app.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Client-Platform': 'android' },
      body: JSON.stringify({
        name: 'Regular Member',
        email: 'member@example.com',
        password: 'Password123',
      }),
    });
    const userToken = ((await userReg.json()) as { data: { accessToken: string } }).data
      .accessToken;

    const forbiddenUsers = await app.request('/api/users', {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    expect(forbiddenUsers.status).toBe(403);

    // Profile PATCH works
    const patchRes = await app.request('/api/users/me', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({ name: 'Updated Member' }),
    });
    expect(patchRes.status).toBe(200);
    const patchJson = (await patchRes.json()) as { data: { user: { name: string } } };
    expect(patchJson.data.user.name).toBe('Updated Member');

    // Admin login & directory access works
    const adminLogin = await app.request('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Client-Platform': 'android' },
      body: JSON.stringify({
        email: 'admin@example.com',
        password: 'AdminPass123',
      }),
    });
    expect(adminLogin.status).toBe(200);
    const adminToken = ((await adminLogin.json()) as { data: { accessToken: string } }).data
      .accessToken;

    const adminList = await app.request('/api/users?page=1&limit=5', {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    expect(adminList.status).toBe(200);
    const adminListJson = (await adminList.json()) as {
      data: unknown[];
      meta: { pagination: { total: number } };
    };
    expect(adminListJson.meta.pagination.total).toBe(2);

    // Logout revokes token so subsequent calls fail with 401
    const logoutRes = await app.request('/api/auth/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${userToken}` },
    });
    expect(logoutRes.status).toBe(200);

    const afterLogout = await app.request('/api/auth/me', {
      headers: { Authorization: `Bearer ${userToken}` },
    });
    expect(afterLogout.status).toBe(401);
  });

  it('returns 400 validation envelope and 429 rate limit errors properly', async () => {
    const badRes = await app.request('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'A', email: 'bad', password: '123' }),
    });
    expect(badRes.status).toBe(400);
    const badJson = (await badRes.json()) as {
      success: false;
      error: { code: string; details: Record<string, string[]> };
    };
    expect(badJson.error.code).toBe('VALIDATION_ERROR');
    expect(badJson.error.details.email).toBeDefined();

    // Trigger auth rate limit (max 20 per 15 min)
    for (let i = 0; i < 20; i += 1) {
      await app.request('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-enable-rate-limit': 'true',
          'x-forwarded-for': '203.0.113.42',
        },
        body: JSON.stringify({ email: 'nobody@example.com', password: 'bad' }),
      });
    }

    const limitedRes = await app.request('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-enable-rate-limit': 'true',
        'x-forwarded-for': '203.0.113.42',
      },
      body: JSON.stringify({ email: 'nobody@example.com', password: 'bad' }),
    });
    expect(limitedRes.status).toBe(429);
    expect(limitedRes.headers.get('retry-after')).toBeTruthy();

    const notFound = await app.request('/api/does-not-exist');
    expect(notFound.status).toBe(404);
  });
});
