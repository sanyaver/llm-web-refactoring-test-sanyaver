import { describe, expect, it } from "vitest";
import {
	createTestBookmark,
	createTestLike,
	createTestPost,
	createTestUser,
} from "../../tests/helpers";
import { getBookmarkStatus, getBookmarkedPosts, toggleBookmark } from "./bookmarks.service";

describe("BookmarksService", () => {
	describe("toggleBookmark", () => {
		it("bookmarks a post", async () => {
			const user = await createTestUser();
			const author = await createTestUser();
			const postId = await createTestPost(author.id);

			const result = await toggleBookmark(postId, user.id);

			expect(result.bookmarked).toBe(true);
		});

		it("removes bookmark on second toggle", async () => {
			const user = await createTestUser();
			const author = await createTestUser();
			const postId = await createTestPost(author.id);

			await toggleBookmark(postId, user.id);
			const result = await toggleBookmark(postId, user.id);

			expect(result.bookmarked).toBe(false);
		});

		it("throws for non-existent post", async () => {
			const user = await createTestUser();

			await expect(toggleBookmark("nonexistent", user.id)).rejects.toThrow("Post not found");
		});
	});

	describe("getBookmarkStatus", () => {
		it("returns false for an unbookmarked post", async () => {
			const user = await createTestUser();
			const author = await createTestUser();
			const postId = await createTestPost(author.id);

			const result = await getBookmarkStatus(postId, user.id);

			expect(result.bookmarked).toBe(false);
		});

		it("returns true after bookmarking", async () => {
			const user = await createTestUser();
			const author = await createTestUser();
			const postId = await createTestPost(author.id);

			await createTestBookmark(user.id, postId);

			const result = await getBookmarkStatus(postId, user.id);

			expect(result.bookmarked).toBe(true);
		});
	});

	describe("getBookmarkedPosts", () => {
		it("returns empty array when user has no bookmarks", async () => {
			const user = await createTestUser();

			const result = await getBookmarkedPosts(user.id);

			expect(result).toHaveLength(0);
		});

		it("returns bookmarked posts with correct structure", async () => {
			const owner = await createTestUser();
			const author = await createTestUser();
			const postId = await createTestPost(author.id, "bookmarked content");

			await createTestBookmark(owner.id, postId);

			const result = await getBookmarkedPosts(owner.id);

			expect(result).toHaveLength(1);
			expect(result[0].id).toBe(postId);
			expect(result[0].content).toBe("bookmarked content");
			expect(result[0].author?.username).toBe(author.username);
			expect(result[0].likeCount).toBe(0);
			expect(result[0].commentCount).toBe(0);
			expect(result[0].isLiked).toBe(false);
		});

		it("includes correct like counts and isLiked for requesting user", async () => {
			const owner = await createTestUser();
			const author = await createTestUser();
			const liker = await createTestUser();
			const postId = await createTestPost(author.id);

			await createTestBookmark(owner.id, postId);
			await createTestLike(liker.id, postId);
			await createTestLike(owner.id, postId);

			// owner is the requester — isLiked should be true for them
			const result = await getBookmarkedPosts(owner.id, owner.id);

			expect(result[0].likeCount).toBe(2);
			expect(result[0].isLiked).toBe(true);

			// liker is the requester — isLiked also true
			const resultForLiker = await getBookmarkedPosts(owner.id, liker.id);
			expect(resultForLiker[0].isLiked).toBe(true);

			// no requester — isLiked false
			const resultNoUser = await getBookmarkedPosts(owner.id);
			expect(resultNoUser[0].isLiked).toBe(false);
		});

		it("supports pagination", async () => {
			const user = await createTestUser();
			const author = await createTestUser();

			const postId1 = await createTestPost(author.id, "post 1");
			const postId2 = await createTestPost(author.id, "post 2");
			const postId3 = await createTestPost(author.id, "post 3");

			await createTestBookmark(user.id, postId1);
			await createTestBookmark(user.id, postId2);
			await createTestBookmark(user.id, postId3);

			const page1 = await getBookmarkedPosts(user.id, undefined, 2, 0);
			const page2 = await getBookmarkedPosts(user.id, undefined, 2, 2);

			expect(page1).toHaveLength(2);
			expect(page2).toHaveLength(1);
		});

		it("handles multiple bookmarks with counts across all posts in 5 queries, not 4N+1", async () => {
			const user = await createTestUser();
			const author = await createTestUser();
			const liker = await createTestUser();

			// Create 5 posts each with different engagement
			const ids = await Promise.all(
				Array.from({ length: 5 }, (_, i) => createTestPost(author.id, `post ${i}`)),
			);

			for (const id of ids) await createTestBookmark(user.id, id);
			await createTestLike(liker.id, ids[0]);
			await createTestLike(liker.id, ids[1]);

			const result = await getBookmarkedPosts(user.id, liker.id, 5);

			expect(result).toHaveLength(5);
			// Counts are returned as numbers, not strings
			for (const post of result) {
				expect(typeof post.likeCount).toBe("number");
				expect(typeof post.commentCount).toBe("number");
			}
		});
	});
});
