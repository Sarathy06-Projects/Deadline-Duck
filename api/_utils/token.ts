import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';

/**
 * Generates a high-entropy opaque session token (256-bit).
 */
export function generateRawToken(): string {
  return randomBytes(32).toString('base64url');
}

/**
 * Computes a deterministic SHA-256 hex digest of a session token for database storage.
 * Raw tokens are never stored in PostgreSQL.
 */
export function hashSessionToken(rawToken: string): string {
  return createHash('sha256').update(rawToken, 'utf8').digest('hex');
}

function computeSignature(rawToken: string, secret: string): string {
  return createHmac('sha256', secret).update(rawToken, 'utf8').digest('base64url');
}

/**
 * Signs an opaque token with HMAC-SHA256 so forged/corrupted tokens can be
 * rejected in constant time before querying the database.
 */
export function signSessionToken(rawToken: string, secret: string): string {
  const sig = computeSignature(rawToken, secret);
  return `${rawToken}.${sig}`;
}

/**
 * Verifies a signed token (`<rawToken>.<sig>`) and returns the rawToken if valid, or null.
 */
export function verifySignedSessionToken(signedToken: string, secret: string): string | null {
  const parts = signedToken.split('.');
  if (parts.length !== 2) {
    return null;
  }

  const [rawToken, providedSig] = parts;
  if (!rawToken || !providedSig || rawToken.length < 32) {
    return null;
  }

  const expectedSig = computeSignature(rawToken, secret);
  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');

  if (providedBuf.length !== expectedBuf.length) {
    return null;
  }

  if (!timingSafeEqual(providedBuf, expectedBuf)) {
    return null;
  }

  return rawToken;
}
