import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { usersHandler } from "../users.handler";

vi.mock("../../../services/users.service", () => ({
	getUser: vi.fn(),
	updateProfile: vi.fn(),
}));

vi.mock("../../../middleware/auth", () => ({
	validateSessionToken: vi.fn(),
}));

import { validateSessionToken } from "../../../middleware/auth";
import { getUser, updateProfile } from "../../../services/users.service";

describe("UsersHandler", () => {
	beforeEach(() => vi.clearAllMocks());
	afterEach(() => vi.resetAllMocks());

	const mockAuth = (userId = "user-123") =>
		vi.mocked(validateSessionToken).mockReturnValue({
			userId,
			username: "testuser",
			role: "user",
		});

	const mockAuthFail = () =>
		vi.mocked(validateSessionToken).mockImplementation(() => {
			throw new Error("Invalid or expired session token");
		});

	const mockUserData = {
		id: "user-456",
		email: "alice@example.com",
		username: "alice",
		displayName: "Alice",
		avatarUrl: null,
		bio: null,
		role: "user" as const,
		createdAt: new Date("2024-01-01"),
		followerCount: 10,
		followingCount: 5,
		postCount: 20,
		isFollowing: false,
	};

	describe("getUser", () => {
		it("returns user data without authentication", async () => {
			vi.mocked(getUser).mockResolvedValue(mockUserData);

			const result = await usersHandler.getUser({ username: "alice" });

			expect(result.id).toBe("user-456");
			expect(result.username).toBe("alice");
			expect(result.followerCount).toBe(10);
			expect(result.postCount).toBe(20);
			expect(getUser).toHaveBeenCalledWith("alice", undefined);
		});

		it("passes userId when authenticated so isFollowing is set", async () => {
			mockAuth("viewer-789");
			vi.mocked(getUser).mockResolvedValue({ ...mockUserData, isFollowing: true });

			const result = await usersHandler.getUser({
				username: "alice",
				sessionToken: "valid-token",
			});

			expect(result.isFollowing).toBe(true);
			expect(getUser).toHaveBeenCalledWith("alice", "viewer-789");
		});

		it("falls back to unauthenticated access on invalid token", async () => {
			mockAuthFail();
			vi.mocked(getUser).mockResolvedValue(mockUserData);

			const result = await usersHandler.getUser({
				username: "alice",
				sessionToken: "invalid-token",
			});

			expect(result.id).toBe("user-456");
			expect(getUser).toHaveBeenCalledWith("alice", undefined);
		});

		it("converts null avatarUrl and bio to undefined in the response", async () => {
			vi.mocked(getUser).mockResolvedValue({ ...mockUserData, avatarUrl: null, bio: null });

			const result = await usersHandler.getUser({ username: "alice" });

			expect(result.avatarUrl).toBeUndefined();
			expect(result.bio).toBeUndefined();
		});

		it("propagates user not found error", async () => {
			vi.mocked(getUser).mockRejectedValue(new Error("User not found"));

			await expect(usersHandler.getUser({ username: "nonexistent" })).rejects.toThrow(
				"User not found",
			);
		});
	});

	describe("updateProfile", () => {
		it("updates profile with valid session token", async () => {
			mockAuth();
			vi.mocked(updateProfile).mockResolvedValue({ success: true });

			const result = await usersHandler.updateProfile({
				sessionToken: "valid-token",
				displayName: "New Name",
				bio: "New bio",
			});

			expect(result.success).toBe(true);
			expect(updateProfile).toHaveBeenCalledWith({
				userId: "user-123",
				displayName: "New Name",
				bio: "New bio",
				avatarUrl: undefined,
			});
		});

		it("returns error for invalid session token", async () => {
			mockAuthFail();

			const result = await usersHandler.updateProfile({
				sessionToken: "invalid-token",
				displayName: "New Name",
			});

			expect(result.success).toBe(false);
			expect(result.error).toBe("Invalid or expired session token");
			expect(updateProfile).not.toHaveBeenCalled();
		});

		it("converts empty string fields to undefined", async () => {
			mockAuth();
			vi.mocked(updateProfile).mockResolvedValue({ success: true });

			await usersHandler.updateProfile({
				sessionToken: "valid-token",
				displayName: "",
				bio: "",
				avatarUrl: "",
			});

			expect(updateProfile).toHaveBeenCalledWith({
				userId: "user-123",
				displayName: undefined,
				bio: undefined,
				avatarUrl: undefined,
			});
		});
	});
});
