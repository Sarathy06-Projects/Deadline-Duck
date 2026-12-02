import { afterEach, describe, expect, it } from 'vitest';
import { getServerEnv, resetServerEnvCache } from '../_utils/env.js';
import { hashPassword, runDummyPasswordCheck, verifyPassword } from '../_utils/password.js';
import {
  generateRawToken,
  hashSessionToken,
  signSessionToken,
  verifySignedSessionToken,
} from '../_utils/token.js';

describe('security primitives', () => {
  const originalEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...originalEnv };
    resetServerEnvCache();
  });

  it('hashes and verifies passwords with Argon2id PHC encoding', async () => {
    const hash = await hashPassword('StrongPass99');
    expect(hash.startsWith('$argon2id$')).toBe(true);

    expect(await verifyPassword('StrongPass99', hash)).toBe(true);
    expect(await verifyPassword('WrongPass99', hash)).toBe(false);
    expect(await verifyPassword('StrongPass99', 'corrupted-hash')).toBe(false);
  });

  it('executes dummy password verification safely without throwing', async () => {
    await expect(runDummyPasswordCheck('AnyPassword1')).resolves.toBeUndefined();
  });

  it('signs and verifies session tokens with constant-time HMAC check', () => {
    const secret = 'test-session-secret-minimum-32-characters-long';
    const raw = generateRawToken();
    const signed = signSessionToken(raw, secret);

    expect(verifySignedSessionToken(signed, secret)).toBe(raw);
    expect(verifySignedSessionToken(signed, 'different-secret-minimum-32-characters')).toBeNull();
    expect(verifySignedSessionToken(`${raw}.tampered`, secret)).toBeNull();
    expect(verifySignedSessionToken('malformed', secret)).toBeNull();

    const digestA = hashSessionToken(raw);
    const digestB = hashSessionToken(raw);
    expect(digestA).toHaveLength(64);
    expect(digestA).toBe(digestB);
    expect(digestA).not.toBe(raw);
  });

  it('requires SESSION_SECRET and DATABASE_URL in production and preview', () => {
    process.env.APP_ENV = 'production';
    delete process.env.SESSION_SECRET;
    delete process.env.DATABASE_URL;
    resetServerEnvCache();

    expect(() => getServerEnv()).toThrow(/SESSION_SECRET/);

    process.env.SESSION_SECRET = '0123456789abcdef0123456789abcdef';
    resetServerEnvCache();
    expect(() => getServerEnv()).toThrow(/DATABASE_URL/);
  });
});
