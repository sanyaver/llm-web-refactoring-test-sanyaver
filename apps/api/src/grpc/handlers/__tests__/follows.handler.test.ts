import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { followsHandler } from "../follows.handler";

vi.mock("../../../services/follows.service", () => ({
	toggleFollow: vi.fn(),
	getFollowStatus: vi.fn(),
	getFollowerCount: vi.fn(),
	getFollowingCount: vi.fn(),
}));

vi.mock("../../../middleware/auth", () => ({
	validateSessionToken: vi.fn(),
}));

import { validateSessionToken } from "../../../middleware/auth";
import {
	getFollowerCount,
	getFollowingCount,
	getFollowStatus,
	toggleFollow,
} from "../../../services/follows.service";

describe("FollowsHandler", () => {
	beforeEach(() => vi.clearAllMocks());
	afterEach(() => vi.resetAllMocks());

	const mockAuth = () =>
		vi.mocked(validateSessionToken).mockReturnValue({
			userId: "user-123",
			username: "testuser",
			role: "user",
		});

	const mockAuthFail = () =>
		vi.mocked(validateSessionToken).mockImplementation(() => {
			throw new Error("Invalid or expired session token");
		});

	describe("toggleFollow", () => {
		it("follows a user with valid session token", async () => {
			mockAuth();
			vi.mocked(toggleFollow).mockResolvedValue({ following: true });

			const result = await followsHandler.toggleFollow({
				sessionToken: "valid-token",
				username: "targetuser",
			});

			expect(result.success).toBe(true);
			expect(result.following).toBe(true);
			expect(toggleFollow).toHaveBeenCalledWith("targetuser", "user-123");
		});

		it("unfollows a followed user", async () => {
			mockAuth();
			vi.mocked(toggleFollow).mockResolvedValue({ following: false });

			const result = await followsHandler.toggleFollow({
				sessionToken: "valid-token",
				username: "targetuser",
			});

			expect(result.success).toBe(true);
			expect(result.following).toBe(false);
		});

		it("returns error for invalid session token", async () => {
			mockAuthFail();

			const result = await followsHandler.toggleFollow({
				sessionToken: "invalid-token",
				username: "targetuser",
			});

			expect(result.success).toBe(false);
			expect(result.following).toBe(false);
			expect(result.error).toBe("Invalid or expired session token");
			expect(toggleFollow).not.toHaveBeenCalled();
		});

		it("returns error when trying to follow self", async () => {
			mockAuth();
			vi.mocked(toggleFollow).mockRejectedValue(new Error("You cannot follow yourself"));

			const result = await followsHandler.toggleFollow({
				sessionToken: "valid-token",
				username: "testuser",
			});

			expect(result.success).toBe(false);
			expect(result.error).toBe("You cannot follow yourself");
		});

		it("returns error when target user not found", async () => {
			mockAuth();
			vi.mocked(toggleFollow).mockRejectedValue(new Error("User not found"));

			const result = await followsHandler.toggleFollow({
				sessionToken: "valid-token",
				username: "nonexistent",
			});

			expect(result.success).toBe(false);
			expect(result.error).toBe("User not found");
		});
	});

	describe("getFollowStatus", () => {
		it("returns follow status for authenticated user", async () => {
			mockAuth();
			vi.mocked(getFollowStatus).mockResolvedValue({ following: true });

			const result = await followsHandler.getFollowStatus({
				sessionToken: "valid-token",
				username: "targetuser",
			});

			expect(result.following).toBe(true);
			expect(getFollowStatus).toHaveBeenCalledWith("targetuser", "user-123");
		});

		it("returns false silently for invalid token", async () => {
			mockAuthFail();

			const result = await followsHandler.getFollowStatus({
				sessionToken: "invalid-token",
				username: "targetuser",
			});

			expect(result.following).toBe(false);
			expect(getFollowStatus).not.toHaveBeenCalled();
		});
	});

	describe("getFollowerCount", () => {
		it("returns follower count (no auth required)", async () => {
			vi.mocked(getFollowerCount).mockResolvedValue({ count: 42 });

			const result = await followsHandler.getFollowerCount({ username: "targetuser" });

			expect(result.count).toBe(42);
			expect(getFollowerCount).toHaveBeenCalledWith("targetuser");
		});

		it("returns 0 silently when user not found", async () => {
			vi.mocked(getFollowerCount).mockRejectedValue(new Error("User not found"));

			const result = await followsHandler.getFollowerCount({ username: "nonexistent" });

			expect(result.count).toBe(0);
		});
	});

	describe("getFollowingCount", () => {
		it("returns following count (no auth required)", async () => {
			vi.mocked(getFollowingCount).mockResolvedValue({ count: 15 });

			const result = await followsHandler.getFollowingCount({ username: "targetuser" });

			expect(result.count).toBe(15);
			expect(getFollowingCount).toHaveBeenCalledWith("targetuser");
		});

		it("returns 0 silently when user not found", async () => {
			vi.mocked(getFollowingCount).mockRejectedValue(new Error("User not found"));

			const result = await followsHandler.getFollowingCount({ username: "nonexistent" });

			expect(result.count).toBe(0);
		});
	});
});
