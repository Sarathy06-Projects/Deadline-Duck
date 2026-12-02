import { randomBytes } from 'node:crypto';
import { argon2Verify, argon2id } from 'hash-wasm';

// OWASP Password Storage Cheat Sheet (minimum Argon2id configuration: m=19 MiB, t=2, p=1)
const ARGON2_MEMORY_KIB = 19_456;
const ARGON2_ITERATIONS = 2;
const ARGON2_PARALLELISM = 1;
const ARGON2_HASH_LENGTH = 32;
const SALT_BYTES = 16;

// Precomputed dummy PHC hash used during unknown-email login attempts to equalize timing.
const DUMMY_PHC_HASH =
  '$argon2id$v=19$m=19456,t=2,p=1$AAAAAAAAAAAAAAAAAAAAAA$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  return argon2id({
    password,
    salt,
    parallelism: ARGON2_PARALLELISM,
    iterations: ARGON2_ITERATIONS,
    memorySize: ARGON2_MEMORY_KIB,
    hashLength: ARGON2_HASH_LENGTH,
    outputType: 'encoded',
  });
}

export async function verifyPassword(password: string, encodedHash: string): Promise<boolean> {
  try {
    return await argon2Verify({
      password,
      hash: encodedHash,
    });
  } catch {
    return false;
  }
}

export async function runDummyPasswordCheck(password: string): Promise<void> {
  try {
    await argon2Verify({
      password,
      hash: DUMMY_PHC_HASH,
    });
  } catch {
    // Ignore errors from dummy verification
  }
}
