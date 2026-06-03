import { describe, expect, it } from "vitest";
import { createTestComment, createTestLike, createTestPost, createTestUser } from "../../tests/helpers";
import { getPostCountsBatch } from "./post-counts";

describe("getPostCountsBatch", () => {
	it("returns an empty map for an empty postIds array", async () => {
		const result = await getPostCountsBatch([]);
		expect(result.size).toBe(0);
	});

	it("returns zero counts for a post with no engagement", async () => {
		const user = await createTestUser();
		const postId = await createTestPost(user.id);

		const result = await getPostCountsBatch([postId]);

		expect(result.get(postId)).toEqual({ likeCount: 0, commentCount: 0, isLiked: false });
	});

	it("returns correct like count", async () => {
		const author = await createTestUser();
		const liker1 = await createTestUser();
		const liker2 = await createTestUser();
		const postId = await createTestPost(author.id);

		await createTestLike(liker1.id, postId);
		await createTestLike(liker2.id, postId);

		const result = await getPostCountsBatch([postId]);

		expect(result.get(postId)?.likeCount).toBe(2);
	});

	it("returns correct comment count", async () => {
		const author = await createTestUser();
		const commenter = await createTestUser();
		const postId = await createTestPost(author.id);

		await createTestComment(postId, commenter.id, "first comment");
		await createTestComment(postId, commenter.id, "second comment");

		const result = await getPostCountsBatch([postId]);

		expect(result.get(postId)?.commentCount).toBe(2);
	});

	it("sets isLiked true only for the requesting user", async () => {
		const author = await createTestUser();
		const liker = await createTestUser();
		const other = await createTestUser();
		const postId = await createTestPost(author.id);

		await createTestLike(liker.id, postId);

		const forLiker = await getPostCountsBatch([postId], liker.id);
		const forOther = await getPostCountsBatch([postId], other.id);
		const noUser = await getPostCountsBatch([postId]);

		expect(forLiker.get(postId)?.isLiked).toBe(true);
		expect(forOther.get(postId)?.isLiked).toBe(false);
		expect(noUser.get(postId)?.isLiked).toBe(false);
	});

	it("handles multiple posts in a single call — counts are isolated per post", async () => {
		const user = await createTestUser();
		const liker = await createTestUser();

		const postA = await createTestPost(user.id, "post A");
		const postB = await createTestPost(user.id, "post B");
		const postC = await createTestPost(user.id, "post C");

		await createTestLike(liker.id, postA);
		await createTestLike(liker.id, postB);
		await createTestComment(postB, user.id, "comment on B");

		const result = await getPostCountsBatch([postA, postB, postC], liker.id);

		expect(result.get(postA)).toEqual({ likeCount: 1, commentCount: 0, isLiked: true });
		expect(result.get(postB)).toEqual({ likeCount: 1, commentCount: 1, isLiked: true });
		expect(result.get(postC)).toEqual({ likeCount: 0, commentCount: 0, isLiked: false });
	});

	it("returns numeric counts, not strings (SQLite COUNT returns strings at runtime)", async () => {
		const user = await createTestUser();
		const liker = await createTestUser();
		const postId = await createTestPost(user.id);

		await createTestLike(liker.id, postId);
		await createTestComment(postId, liker.id, "a comment");

		const result = await getPostCountsBatch([postId]);
		const counts = result.get(postId)!;

		expect(typeof counts.likeCount).toBe("number");
		expect(typeof counts.commentCount).toBe("number");
		expect(counts.likeCount).toBe(1);
		expect(counts.commentCount).toBe(1);
	});
});
