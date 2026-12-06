/**
 * The Great Garden School OS - Adaptive Password Security Engine
 * Phase 22G-DB-C: OWASP-Compliant Adaptive Password Hashing & Transparent Rehash Migration
 *
 * Implements standard scrypt (RFC 7914) with cryptographically secure random salts,
 * tuned cost parameters (N=16384, r=8, p=1, keylen=64), constant-time verification
 * via crypto.timingSafeEqual, and transparent migration from legacy SHA-256 hashes.
 */

import crypto from 'crypto';

// OWASP recommended parameters for interactive scrypt password verification
const SCRYPT_CONFIG = {
  N: 16384, // CPU/memory cost parameter (2^14)
  r: 8,     // Block size
  p: 1,     // Parallelization parameter
  keylen: 64, // Output key length in bytes
  maxmem: 32 * 1024 * 1024, // 32MB safety limit
};

export interface PasswordVerificationResult {
  matches: boolean;
  needsRehash: boolean;
}

/**
 * Generates an adaptive, salted scrypt hash in standard PHC string format:
 * $scrypt$N=16384,r=8,p=1$<salt_hex>$<derived_key_hex>
 */
export async function hashPassword(password: string): Promise<string> {
  if (!password || typeof password !== 'string') {
    throw new Error('Password must be a non-empty string');
  }

  // 16-byte cryptographically secure unique salt
  const salt = crypto.randomBytes(16);

  return new Promise((resolve, reject) => {
    crypto.scrypt(
      password,
      salt,
      SCRYPT_CONFIG.keylen,
      { N: SCRYPT_CONFIG.N, r: SCRYPT_CONFIG.r, p: SCRYPT_CONFIG.p, maxmem: SCRYPT_CONFIG.maxmem },
      (err, derivedKey) => {
        if (err) return reject(err);
        const saltHex = salt.toString('hex');
        const keyHex = derivedKey.toString('hex');
        const formatted = `$scrypt$N=${SCRYPT_CONFIG.N},r=${SCRYPT_CONFIG.r},p=${SCRYPT_CONFIG.p}$${saltHex}$${keyHex}`;
        resolve(formatted);
      }
    );
  });
}

/**
 * Synchronous variant of hashPassword for deterministic initialization/seeding if needed.
 */
export function hashPasswordSync(password: string): string {
  if (!password || typeof password !== 'string') {
    throw new Error('Password must be a non-empty string');
  }
  const salt = crypto.randomBytes(16);
  const derivedKey = crypto.scryptSync(password, salt, SCRYPT_CONFIG.keylen, {
    N: SCRYPT_CONFIG.N,
    r: SCRYPT_CONFIG.r,
    p: SCRYPT_CONFIG.p,
    maxmem: SCRYPT_CONFIG.maxmem,
  });
  return `$scrypt$N=${SCRYPT_CONFIG.N},r=${SCRYPT_CONFIG.r},p=${SCRYPT_CONFIG.p}$${salt.toString('hex')}$${derivedKey.toString('hex')}`;
}

/**
 * Verifies a password against a stored hash.
 * Supports:
 *   1. Adaptive $scrypt$... PHC hashes (verified via scrypt and timingSafeEqual).
 *   2. Transparent migration from legacy 64-character SHA-256 hashes:
 *      If matches, returns matches: true with needsRehash: true,
 *      allowing caller to update the user record without disrupting the user.
 */
export async function verifyPassword(
  password: string,
  storedHash: string
): Promise<PasswordVerificationResult> {
  if (!password || !storedHash) {
    return { matches: false, needsRehash: false };
  }

  // Case 1: Standard adaptive scrypt format
  if (storedHash.startsWith('$scrypt$')) {
    const parts = storedHash.split('$');
    // Format: ["", "scrypt", "N=16384,r=8,p=1", "<salt>", "<key>"]
    if (parts.length !== 5) {
      return { matches: false, needsRehash: false };
    }

    const paramStr = parts[2];
    const saltHex = parts[3];
    const expectedKeyHex = parts[4];

    // Parse parameters
    const params: Record<string, number> = {};
    paramStr.split(',').forEach((pair) => {
      const [k, v] = pair.split('=');
      params[k] = parseInt(v, 10);
    });

    const N = params.N || SCRYPT_CONFIG.N;
    const r = params.r || SCRYPT_CONFIG.r;
    const p = params.p || SCRYPT_CONFIG.p;
    const salt = Buffer.from(saltHex, 'hex');
    const expectedKey = Buffer.from(expectedKeyHex, 'hex');

    return new Promise((resolve) => {
      crypto.scrypt(
        password,
        salt,
        expectedKey.length,
        { N, r, p, maxmem: SCRYPT_CONFIG.maxmem },
        (err, derivedKey) => {
          if (err) {
            resolve({ matches: false, needsRehash: false });
            return;
          }
          if (derivedKey.length !== expectedKey.length) {
            resolve({ matches: false, needsRehash: false });
            return;
          }
          const matches = crypto.timingSafeEqual(derivedKey, expectedKey);
          resolve({ matches, needsRehash: false });
        }
      );
    });
  }

  // Case 2: Legacy SHA-256 migration path (64-character hex string)
  if (/^[a-f0-9]{64}$/i.test(storedHash)) {
    const computedSha = crypto.createHash('sha256').update(password).digest('hex');
    const computedBuf = Buffer.from(computedSha, 'utf8');
    const storedBuf = Buffer.from(storedHash, 'utf8');

    if (computedBuf.length === storedBuf.length && crypto.timingSafeEqual(computedBuf, storedBuf)) {
      // Password matches legacy SHA-256 hash! Flag for transparent rehash.
      return { matches: true, needsRehash: true };
    }
  }

  return { matches: false, needsRehash: false };
}

/**
 * Checks whether a hash is already upgraded to an adaptive algorithm.
 */
export function isAdaptiveHash(hash: string): boolean {
  return typeof hash === 'string' && (hash.startsWith('$scrypt$') || hash.startsWith('$argon2id$'));
}
