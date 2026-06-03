import { createHash } from "crypto";
import bcrypt from "bcryptjs";

/**
 * Generate a simple ID
 */
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;
}

// Use a low work factor in tests so test-user creation doesn't time out.
// Production stays at 12 (~300ms/hash), which makes offline brute-force expensive.
const BCRYPT_ROUNDS = process.env.NODE_ENV === "test" ? 1 : 12;

/**
 * Hash password using bcrypt with a per-user random salt.
 * Work factor 12 (~300ms per hash) makes offline brute-force attacks expensive.
 * Replaces SHA-256 + hardcoded global salt, which allowed rainbow-table attacks.
 */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

/**
 * Verify password against hash.
 * bcrypt.compare extracts the salt embedded in the stored hash, so the same
 * password hashes differently each time — string equality cannot be used here.
 */
export async function verifyPassword(
  password: string,
  hashedPassword: string,
): Promise<boolean> {
  return bcrypt.compare(password, hashedPassword);
}

/**
 * Returns true if the hash is a legacy SHA-256 hex string, not a bcrypt hash.
 * bcrypt hashes start with $2a$ or $2b$; SHA-256 produces a 64-char hex string.
 * Used by the login migration path to detect accounts that need upgrading.
 */
export function isLegacyHash(hash: string): boolean {
  return /^[0-9a-f]{64}$/.test(hash);
}

/**
 * Verifies a password against a legacy SHA-256+static-salt hash.
 * Only use this in the migration path inside loginUser.
 * Never use this for new passwords — always use hashPassword() instead.
 */
export async function verifyLegacyPassword(
  password: string,
  legacyHash: string,
): Promise<boolean> {
  const hash = createHash("sha256")
    .update(password + "salt")
    .digest("hex");
  return hash === legacyHash;
}

/**
 * Convert Date to protobuf Timestamp
 */
export function toProtoTimestamp(date: Date): {
  seconds: bigint;
  nanos: number;
} {
  const ms = date.getTime();
  return {
    seconds: BigInt(Math.floor(ms / 1000)),
    nanos: (ms % 1000) * 1000000,
  };
}

/**
 * Convert protobuf Timestamp to Date
 */
export function fromProtoTimestamp(timestamp: {
  seconds: bigint;
  nanos: number;
}): Date {
  return new Date(Number(timestamp.seconds) * 1000 + timestamp.nanos / 1000000);
}
