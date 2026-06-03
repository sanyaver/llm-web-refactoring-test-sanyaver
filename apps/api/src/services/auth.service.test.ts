import { createHash } from "crypto";
import { eq } from "drizzle-orm";
import jwt from "jsonwebtoken";
import { describe, expect, it, vi } from "vitest";
import { createTestUser } from "../../tests/helpers";
import { db, schema } from "../db";
import { createSessionToken, validateSessionToken } from "../middleware/auth";
import { getCurrentUser, loginUser, registerUser } from "./auth.service";
import { generateId, isLegacyHash } from "./utils";

const { users } = schema;

describe("AuthService", () => {
	describe("registerUser", () => {
		it("registers a new user with valid input", async () => {
			const result = await registerUser({
				email: "new@example.com",
				username: "newuser",
				displayName: "New User",
				password: "password123",
			});

			expect(result.userId).toBeDefined();
			expect(result.sessionToken).toBeDefined();

			// Verify user was created in database
			const user = await db.select().from(users).where(eq(users.id, result.userId)).get();

			expect(user).toBeDefined();
			expect(user?.email).toBe("new@example.com");
			expect(user?.username).toBe("newuser");
			expect(user?.role).toBe("user");
		});

		it("rejects duplicate email", async () => {
			await createTestUser({ email: "taken@example.com" });

			await expect(
				registerUser({
					email: "taken@example.com",
					username: "newuser",
					displayName: "New User",
					password: "password123",
				}),
			).rejects.toThrow("User with this email already exists");
		});

		it("rejects duplicate username", async () => {
			await createTestUser({ username: "takenname" });

			await expect(
				registerUser({
					email: "new@example.com",
					username: "takenname",
					displayName: "New User",
					password: "password123",
				}),
			).rejects.toThrow("Username already taken");
		});
	});

	describe("loginUser", () => {
		it("logs in with valid credentials", async () => {
			await createTestUser({
				email: "login@example.com",
				password: "correctpassword",
			});

			const result = await loginUser({
				email: "login@example.com",
				password: "correctpassword",
			});

			expect(result.userId).toBeDefined();
			expect(result.sessionToken).toBeDefined();
		});

		it("rejects invalid email", async () => {
			await expect(
				loginUser({
					email: "nonexistent@example.com",
					password: "password123",
				}),
			).rejects.toThrow("Invalid email or password");
		});

		it("rejects invalid password", async () => {
			await createTestUser({
				email: "user@example.com",
				password: "correctpassword",
			});

			await expect(
				loginUser({
					email: "user@example.com",
					password: "wrongpassword",
				}),
			).rejects.toThrow("Invalid email or password");
		});

		it("rejects banned user", async () => {
			const user = await createTestUser({
				email: "banned@example.com",
				password: "password123",
			});

			// Ban the user
			await db
				.update(users)
				.set({
					bannedAt: new Date(),
					bannedReason: "Violated ToS",
				})
				.where(eq(users.id, user.id));

			await expect(
				loginUser({
					email: "banned@example.com",
					password: "password123",
				}),
			).rejects.toThrow("Account banned: Violated ToS");
		});
	});

	describe("getCurrentUser", () => {
		it("returns user data for valid userId", async () => {
			const testUser = await createTestUser({
				email: "current@example.com",
				username: "currentuser",
				displayName: "Current User",
			});

			const user = await getCurrentUser(testUser.id);

			expect(user.id).toBe(testUser.id);
			expect(user.email).toBe("current@example.com");
			expect(user.username).toBe("currentuser");
			expect(user.displayName).toBe("Current User");
			expect(user.role).toBe("user");
		});

		it("throws for non-existent user", async () => {
			await expect(getCurrentUser("nonexistent-id")).rejects.toThrow("User not found");
		});
	});

	// --- Credential security tests ---

	describe("password hashing — bcrypt migration", () => {
		it("rejects login for a user whose password hash is a legacy SHA-256 hex string with wrong password", async () => {
			// Insert a user whose password_hash is the old SHA-256 format
			const id = generateId();
			const legacyHash = createHash("sha256").update("correctpassword" + "salt").digest("hex");
			await db.insert(users).values({
				id,
				email: "legacy@example.com",
				username: "legacyuser",
				displayName: "Legacy User",
				passwordHash: legacyHash,
				role: "user",
			});

			await expect(
				loginUser({ email: "legacy@example.com", password: "wrongpassword" }),
			).rejects.toThrow("Invalid email or password");
		});

		it("accepts login for a user with a legacy SHA-256 hash using the correct password", async () => {
			const id = generateId();
			const legacyHash = createHash("sha256").update("correctpassword" + "salt").digest("hex");
			await db.insert(users).values({
				id,
				email: "legacy2@example.com",
				username: "legacyuser2",
				displayName: "Legacy User 2",
				passwordHash: legacyHash,
				role: "user",
			});

			const result = await loginUser({ email: "legacy2@example.com", password: "correctpassword" });
			expect(result.userId).toBe(id);
			expect(result.sessionToken).toBeDefined();
		});

		it("upgrades legacy SHA-256 hash to bcrypt on successful login", async () => {
			const id = generateId();
			const legacyHash = createHash("sha256").update("correctpassword" + "salt").digest("hex");
			await db.insert(users).values({
				id,
				email: "legacy3@example.com",
				username: "legacyuser3",
				displayName: "Legacy User 3",
				passwordHash: legacyHash,
				role: "user",
			});

			await loginUser({ email: "legacy3@example.com", password: "correctpassword" });

			const updated = await db.select().from(users).where(eq(users.id, id)).get();
			// After migration the hash must be bcrypt, not the old 64-char hex
			expect(updated?.passwordHash).toMatch(/^\$2b\$/);
			expect(updated?.passwordHash).not.toMatch(/^[0-9a-f]{64}$/);
		});

		it("can log in again after SHA-256 → bcrypt migration (verifyPassword works on new hash)", async () => {
			const id = generateId();
			const legacyHash = createHash("sha256").update("correctpassword" + "salt").digest("hex");
			await db.insert(users).values({
				id,
				email: "legacy4@example.com",
				username: "legacyuser4",
				displayName: "Legacy User 4",
				passwordHash: legacyHash,
				role: "user",
			});

			// First login triggers migration
			await loginUser({ email: "legacy4@example.com", password: "correctpassword" });
			// Second login must succeed using the new bcrypt hash
			const result = await loginUser({ email: "legacy4@example.com", password: "correctpassword" });
			expect(result.userId).toBe(id);
		});

		it("new registrations store bcrypt hashes, not SHA-256", async () => {
			await registerUser({
				email: "newuser@example.com",
				username: "newbcryptuser",
				displayName: "New User",
				password: "securepassword",
			});

			const user = await db
				.select()
				.from(users)
				.where(eq(users.email, "newuser@example.com"))
				.get();
			// bcrypt hashes start with $2b$; SHA-256 is a 64-char hex string
			expect(user?.passwordHash).toMatch(/^\$2b\$/);
			expect(user?.passwordHash).not.toMatch(/^[0-9a-f]{64}$/);
		});
	});

	describe("JWT secret enforcement", () => {
		it("throws when GRPC_JWT_SECRET is unset at call time", async () => {
			const original = process.env.GRPC_JWT_SECRET;
			delete process.env.GRPC_JWT_SECRET;
			try {
				// registerUser calls createSessionToken which calls requireJwtSecret()
				await expect(
					registerUser({
						email: "secrettest@example.com",
						username: "secrettest",
						displayName: "Secret Test",
						password: "password123",
					}),
				).rejects.toThrow("GRPC_JWT_SECRET environment variable is required");
			} finally {
				process.env.GRPC_JWT_SECRET = original;
			}
		});

		it("rejects a token signed with the old hardcoded default secret", () => {
			// This is the actual attack scenario: an attacker who read the source code
			// could forge tokens with the known default before the fix. After the fix,
			// a token signed with the old default must be invalid.
			const OLD_DEFAULT = "chirp-grpc-jwt-secret-key-at-least-32-chars";
			const forgedAdminToken = jwt.sign(
				{ userId: "attacker", username: "attacker", role: "admin" },
				OLD_DEFAULT,
				{ expiresIn: 300 },
			);
			// Our test secret (from vitest env config) differs from the old default
			expect(() => validateSessionToken(forgedAdminToken)).toThrow(
				"Invalid or expired session token",
			);
		});

		it("rejects a token with a tampered signature", () => {
			const valid = createSessionToken({ userId: "u1", username: "alice", role: "user" });
			// Corrupt the signature portion (last segment of the JWT)
			const [header, payload] = valid.split(".");
			const tampered = `${header}.${payload}.invalidsignature`;
			expect(() => validateSessionToken(tampered)).toThrow("Invalid or expired session token");
		});

		it("rejects an expired token", () => {
			// expiresIn: -1 creates a token already expired by 1 second
			const expired = createSessionToken(
				{ userId: "u1", username: "alice", role: "user" },
				-1,
			);
			expect(() => validateSessionToken(expired)).toThrow("Invalid or expired session token");
		});
	});

	describe("isLegacyHash detection edge cases", () => {
		it("identifies a 64-char lowercase hex string as legacy", () => {
			const sha256 = createHash("sha256").update("password" + "salt").digest("hex");
			expect(isLegacyHash(sha256)).toBe(true);
		});

		it("does not identify a bcrypt hash as legacy", () => {
			// bcrypt hashes start with $2b$ and are ~60 chars
			expect(isLegacyHash("$2b$12$somevalidbcrypthashvalue...................")).toBe(false);
		});

		it("does not match a 63-char hex string (too short)", () => {
			expect(isLegacyHash("a".repeat(63))).toBe(false);
		});

		it("does not match a 65-char hex string (too long)", () => {
			expect(isLegacyHash("a".repeat(65))).toBe(false);
		});

		it("does not match uppercase hex — documents known limitation", () => {
			// Node's createHash always returns lowercase, so this won't occur from
			// our own code. But a hash inserted by an external tool could be uppercase
			// and would not be detected as legacy, causing silent login failure.
			expect(isLegacyHash("A".repeat(64))).toBe(false);
		});

		it("does not match an empty string", () => {
			expect(isLegacyHash("")).toBe(false);
		});
	});

	describe("password hashing — migration failure is best-effort", () => {
		it("login succeeds even if the hash upgrade UPDATE fails", async () => {
			const id = generateId();
			const legacyHash = createHash("sha256").update("correctpassword" + "salt").digest("hex");
			await db.insert(users).values({
				id,
				email: "legacyfail@example.com",
				username: "legacyfailuser",
				displayName: "Legacy Fail",
				passwordHash: legacyHash,
				role: "user",
			});

			// Simulate a DB failure during the migration UPDATE
			const { db: dbModule } = await import("../db");
			const updateSpy = vi.spyOn(dbModule, "update").mockImplementationOnce(() => {
				throw new Error("DB connection lost");
			});

			try {
				// Login must still succeed despite the migration UPDATE failing
				const result = await loginUser({
					email: "legacyfail@example.com",
					password: "correctpassword",
				});
				expect(result.userId).toBe(id);
				expect(result.sessionToken).toBeDefined();
			} finally {
				updateSpy.mockRestore();
			}
		});
	});
});
