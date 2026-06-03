import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { bookmarksHandler } from "../bookmarks.handler";

vi.mock("../../../services/bookmarks.service", () => ({
	toggleBookmark: vi.fn(),
	getBookmarkStatus: vi.fn(),
	getBookmarkedPosts: vi.fn(),
}));

vi.mock("../../../middleware/auth", () => ({
	validateSessionToken: vi.fn(),
}));

import { validateSessionToken } from "../../../middleware/auth";
import {
	getBookmarkedPosts,
	getBookmarkStatus,
	toggleBookmark,
} from "../../../services/bookmarks.service";

describe("BookmarksHandler", () => {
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

	describe("toggleBookmark", () => {
		it("bookmarks a post with valid session token", async () => {
			mockAuth();
			vi.mocked(toggleBookmark).mockResolvedValue({ bookmarked: true });

			const result = await bookmarksHandler.toggleBookmark({
				sessionToken: "valid-token",
				postId: "post-456",
			});

			expect(result.success).toBe(true);
			expect(result.bookmarked).toBe(true);
			expect(toggleBookmark).toHaveBeenCalledWith("post-456", "user-123");
		});

		it("removes bookmark on second toggle", async () => {
			mockAuth();
			vi.mocked(toggleBookmark).mockResolvedValue({ bookmarked: false });

			const result = await bookmarksHandler.toggleBookmark({
				sessionToken: "valid-token",
				postId: "post-456",
			});

			expect(result.success).toBe(true);
			expect(result.bookmarked).toBe(false);
		});

		it("returns error for invalid session token", async () => {
			mockAuthFail();

			const result = await bookmarksHandler.toggleBookmark({
				sessionToken: "invalid-token",
				postId: "post-456",
			});

			expect(result.success).toBe(false);
			expect(result.bookmarked).toBe(false);
			expect(result.error).toBe("Invalid or expired session token");
			expect(toggleBookmark).not.toHaveBeenCalled();
		});

		it("returns error when post not found", async () => {
			mockAuth();
			vi.mocked(toggleBookmark).mockRejectedValue(new Error("Post not found"));

			const result = await bookmarksHandler.toggleBookmark({
				sessionToken: "valid-token",
				postId: "nonexistent",
			});

			expect(result.success).toBe(false);
			expect(result.error).toBe("Post not found");
		});
	});

	describe("getBookmarkStatus", () => {
		it("returns bookmark status for authenticated user", async () => {
			mockAuth();
			vi.mocked(getBookmarkStatus).mockResolvedValue({ bookmarked: true });

			const result = await bookmarksHandler.getBookmarkStatus({
				sessionToken: "valid-token",
				postId: "post-456",
			});

			expect(result.bookmarked).toBe(true);
			expect(getBookmarkStatus).toHaveBeenCalledWith("post-456", "user-123");
		});

		it("returns false silently for invalid token", async () => {
			mockAuthFail();

			const result = await bookmarksHandler.getBookmarkStatus({
				sessionToken: "invalid-token",
				postId: "post-456",
			});

			expect(result.bookmarked).toBe(false);
			expect(getBookmarkStatus).not.toHaveBeenCalled();
		});
	});

	describe("getBookmarkedPosts", () => {
		const mockPosts = [
			{
				id: "post-1",
				content: "Bookmarked post",
				createdAt: new Date(),
				updatedAt: new Date(),
				author: { id: "user-2", username: "author", displayName: "Author", avatarUrl: null },
				likeCount: 3,
				commentCount: 1,
				isLiked: false,
			},
		];

		it("returns bookmarked posts for authenticated user", async () => {
			mockAuth();
			vi.mocked(getBookmarkedPosts).mockResolvedValue(mockPosts);

			const result = await bookmarksHandler.getBookmarkedPosts({
				sessionToken: "valid-token",
				limit: 20,
				offset: 0,
			});

			expect(result.posts).toHaveLength(1);
			expect(result.posts[0].id).toBe("post-1");
			expect(result.posts[0].likeCount).toBe(3);
			expect(getBookmarkedPosts).toHaveBeenCalledWith("user-123", "user-123", 20, 0);
		});

		it("returns empty posts silently for invalid token", async () => {
			mockAuthFail();

			const result = await bookmarksHandler.getBookmarkedPosts({
				sessionToken: "invalid-token",
			});

			expect(result.posts).toHaveLength(0);
			expect(getBookmarkedPosts).not.toHaveBeenCalled();
		});

		it("uses default pagination values", async () => {
			mockAuth();
			vi.mocked(getBookmarkedPosts).mockResolvedValue([]);

			await bookmarksHandler.getBookmarkedPosts({ sessionToken: "valid-token" });

			expect(getBookmarkedPosts).toHaveBeenCalledWith("user-123", "user-123", 20, 0);
		});
	});
});
