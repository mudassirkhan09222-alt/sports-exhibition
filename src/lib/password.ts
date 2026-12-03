import crypto from "crypto";

/**
 * Hashes a plain-text password using scrypt with a random 16-byte salt.
 * Format: "<hex-salt>:<hex-derived-key>"
 */
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derivedKey = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derivedKey}`;
}

/**
 * Verifies a plain-text password against a stored "<salt>:<hash>" string.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(":");
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;

  const expected = Buffer.from(keyHex, "hex");
  const derived = crypto.scryptSync(password, salt, 64);
  if (expected.length !== derived.length) return false;

  return crypto.timingSafeEqual(expected, derived);
}
