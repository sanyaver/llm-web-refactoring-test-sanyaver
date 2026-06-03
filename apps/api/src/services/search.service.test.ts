import { describe, expect, it } from "vitest";
import { createTestLike, createTestPost, createTestUser } from "../../tests/helpers";
import { searchPosts, searchUsers } from "./search.service";

describe("SearchService", () => {
	describe("searchPosts", () => {
		it("returns posts whose content matches the query", async () => {
			const user = await createTestUser();
			await createTestPost(user.id, "TypeScript is great for large projects");
			await createTestPost(user.id, "I love JavaScript too");
			await createTestPost(user.id, "Python for data science");

			const results = await searchPosts("TypeScript");

			expect(results).toHaveLength(1);
			expect(results[0].content).toContain("TypeScript");
		});

		it("returns empty array for empty query", async () => {
			const user = await createTestUser();
			await createTestPost(user.id, "Some post content");

			expect(await searchPosts("")).toHaveLength(0);
			expect(await searchPosts("   ")).toHaveLength(0);
		});

		it("returns empty array when no posts match", async () => {
			const user = await createTestUser();
			await createTestPost(user.id, "Nothing relevant here");

			const results = await searchPosts("zzzznotfound");

			expect(results).toHaveLength(0);
		});

		it("returns multiple matching posts", async () => {
			const user = await createTestUser();
			await createTestPost(user.id, "gRPC is fast");
			await createTestPost(user.id, "gRPC over HTTP/2");
			await createTestPost(user.id, "REST vs gRPC comparison");

			const results = await searchPosts("gRPC");

			expect(results.length).toBeGreaterThanOrEqual(3);
		});

		it("includes correct post structure with counts", async () => {
			const user = await createTestUser();
			const liker = await createTestUser();
			const postId = await createTestPost(user.id, "unique-search-term-xyz");
			await createTestLike(liker.id, postId);

			const results = await searchPosts("unique-search-term-xyz");

			expect(results).toHaveLength(1);
			expect(results[0].id).toBe(postId);
			expect(results[0].author?.username).toBe(user.username);
			expect(results[0].likeCount).toBe(1);
			expect(results[0].commentCount).toBe(0);
			expect(results[0].isLiked).toBe(false);
		});

		it("sets isLiked true for the requesting user", async () => {
			const author = await createTestUser();
			const searcher = await createTestUser();
			const postId = await createTestPost(author.id, "liked-post-search-term");
			await createTestLike(searcher.id, postId);

			const results = await searchPosts("liked-post-search-term", searcher.id);

			expect(results[0].isLiked).toBe(true);
		});

		it("returns counts as numbers, not strings", async () => {
			const user = await createTestUser();
			const liker = await createTestUser();
			const postId = await createTestPost(user.id, "count-type-check-post");
			await createTestLike(liker.id, postId);

			const results = await searchPosts("count-type-check-post");

			expect(typeof results[0].likeCount).toBe("number");
			expect(typeof results[0].commentCount).toBe("number");
		});
	});

	describe("searchUsers", () => {
		it("returns users matching by username", async () => {
			await createTestUser({ username: "typescript_dev", displayName: "TS Dev" });
			await createTestUser({ username: "javascript_dev", displayName: "JS Dev" });

			const results = await searchUsers("typescript");

			expect(results.length).toBeGreaterThanOrEqual(1);
			expect(results.some((u) => u.username === "typescript_dev")).toBe(true);
		});

		it("returns users matching by displayName", async () => {
			await createTestUser({ username: "randomuser1", displayName: "Alice Wonderland" });
			await createTestUser({ username: "randomuser2", displayName: "Bob Smith" });

			const results = await searchUsers("Wonderland");

			expect(results.length).toBeGreaterThanOrEqual(1);
			expect(results.some((u) => u.displayName === "Alice Wonderland")).toBe(true);
		});

		it("returns empty array for empty query", async () => {
			await createTestUser();

			expect(await searchUsers("")).toHaveLength(0);
			expect(await searchUsers("   ")).toHaveLength(0);
		});

		it("returns empty array when no users match", async () => {
			const results = await searchUsers("zzz_no_match_xyz");

			expect(results).toHaveLength(0);
		});

		it("returns correct user structure", async () => {
			await createTestUser({ username: "structurecheck", displayName: "Structure Check User" });

			const results = await searchUsers("structurecheck");

			expect(results[0].id).toBeDefined();
			expect(results[0].username).toBe("structurecheck");
			expect(results[0].displayName).toBe("Structure Check User");
		});
	});
});
