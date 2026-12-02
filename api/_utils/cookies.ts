import type { Context } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { SESSION_COOKIE_NAME } from '@app/shared';
import { getServerEnv } from './env.js';

function shouldUseSecureCookie(c: Context): boolean {
  const env = getServerEnv();
  if (env.IS_SECURE_COOKIE) {
    return true;
  }
  const forwardedProto = c.req.header('x-forwarded-proto');
  return forwardedProto === 'https' || c.req.url.startsWith('https://');
}

export function setSessionCookie(c: Context, signedToken: string, expiresAt: Date): void {
  setCookie(c, SESSION_COOKIE_NAME, signedToken, {
    httpOnly: true,
    secure: shouldUseSecureCookie(c),
    sameSite: 'Lax',
    path: '/',
    expires: expiresAt,
  });
}

export function clearSessionCookie(c: Context): void {
  deleteCookie(c, SESSION_COOKIE_NAME, {
    httpOnly: true,
    secure: shouldUseSecureCookie(c),
    sameSite: 'Lax',
    path: '/',
  });
}

export function getSessionCookie(c: Context): string | undefined {
  return getCookie(c, SESSION_COOKIE_NAME);
}
