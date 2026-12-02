import { Hono, type Context } from 'hono';
import { z } from 'zod';
import { loginSchema, paginationQuerySchema, registerSchema } from '@app/shared';
import { requireAuth, type AppVariables } from '../_middleware/auth.js';
import { rateLimit } from '../_middleware/rateLimit.js';
import {
  listActiveSessions,
  loginUser,
  normalizeClientPlatform,
  registerUser,
  revokeSessionById,
} from '../_services/auth.service.js';
import { clearSessionCookie, setSessionCookie } from '../_utils/cookies.js';
import { created, ok } from '../_utils/response.js';
import { validate, validateJson, validateQuery } from '../_validators/request.js';

const sessionParamSchema = z.object({
  id: z.string().uuid('Invalid session ID format'),
});

const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  keyPrefix: 'auth',
});

export const authRoutes = new Hono<{ Variables: AppVariables }>();

function extractClientMetadata(c: Context) {
  const forwarded = c.req.header('x-forwarded-for');
  const ipAddress = forwarded?.split(',')[0]?.trim() ?? c.req.header('x-real-ip') ?? null;
  return {
    platform: normalizeClientPlatform(c.req.header('x-client-platform')),
    userAgent: c.req.header('user-agent') ?? null,
    ipAddress,
  };
}

authRoutes.post('/register', authRateLimit, validateJson(registerSchema), async (c) => {
  const body = c.req.valid('json');
  const client = extractClientMetadata(c);
  const { payload, signedToken, expiresAt } = await registerUser({
    ...body,
    client,
  });

  if (client.platform === 'web') {
    setSessionCookie(c, signedToken, expiresAt);
  }

  c.header('Cache-Control', 'no-store');
  return created(c, payload);
});

authRoutes.post('/login', authRateLimit, validateJson(loginSchema), async (c) => {
  const body = c.req.valid('json');
  const client = extractClientMetadata(c);
  const { payload, signedToken, expiresAt } = await loginUser({
    ...body,
    client,
  });

  if (client.platform === 'web') {
    setSessionCookie(c, signedToken, expiresAt);
  }

  c.header('Cache-Control', 'no-store');
  return ok(c, payload);
});

authRoutes.post('/logout', requireAuth, async (c) => {
  const authSession = c.get('authSession');
  const authUser = c.get('authUser');

  await revokeSessionById(authSession.id, authUser.id);
  clearSessionCookie(c);
  c.header('Cache-Control', 'no-store');

  return ok(c, { loggedOut: true });
});

authRoutes.get('/me', requireAuth, (c) => {
  const authUser = c.get('authUser');
  const authSession = c.get('authSession');

  c.header('Cache-Control', 'private, no-store');
  return ok(c, {
    user: authUser,
    session: {
      id: authSession.id,
      platform: normalizeClientPlatform(authSession.platform),
      userAgent: authSession.userAgent,
      expiresAt: authSession.expiresAt.toISOString(),
      createdAt: authSession.createdAt.toISOString(),
      isCurrent: true,
    },
  });
});

authRoutes.get('/sessions', requireAuth, validateQuery(paginationQuerySchema), async (c) => {
  const authUser = c.get('authUser');
  const authSession = c.get('authSession');
  const query = c.req.valid('query');

  const result = await listActiveSessions({
    userId: authUser.id,
    currentSessionId: authSession.id,
    page: query.page,
    limit: query.limit,
  });

  c.header('Cache-Control', 'private, no-store');
  return ok(c, result.items, 200, { pagination: result.pagination });
});

authRoutes.delete(
  '/sessions/:id',
  requireAuth,
  validate('param', sessionParamSchema),
  async (c) => {
    const authUser = c.get('authUser');
    const authSession = c.get('authSession');
    const { id } = c.req.valid('param');

    await revokeSessionById(id, authUser.id);
    if (id === authSession.id) {
      clearSessionCookie(c);
    }

    c.header('Cache-Control', 'no-store');
    return ok(c, { revoked: true, sessionId: id });
  },
);
