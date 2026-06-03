import { and, eq, inArray, sql } from "drizzle-orm";
import { db, schema } from "../db";

const { likes, comments } = schema;

export interface PostCounts {
	likeCount: number;
	commentCount: number;
	isLiked: boolean;
}

/**
 * Batch-fetch like counts, comment counts, and isLiked for multiple posts in 3 queries total,
 * regardless of how many posts are in the list.
 *
 * Before (N+1 anti-pattern): getPostCounts() called once per post = 2–3 queries × N posts.
 *   - 10-post feed  → 32 queries
 *   - 10 bookmarks  → 41 queries (also fetched each post individually)
 *
 * After (this function): always 3 queries — two GROUP BY aggregates + one IN filter.
 *   - 10-post feed  → 5 queries
 *   - 10 bookmarks  → 5 queries
 *
 * Use this for every endpoint that returns a list of posts with engagement counts.
 * Never call getPostCounts() in a loop — call this once with all post IDs.
 */
export async function getPostCountsBatch(
	postIds: string[],
	userId?: string,
): Promise<Map<string, PostCounts>> {
	if (postIds.length === 0) return new Map();

	// Queries 1 & 2 run in parallel: aggregate like and comment counts for all posts at once.
	// SQLite COUNT(*) returns a string at runtime despite the <number> annotation — Number() is required.
	const [likeCounts, commentCounts] = await Promise.all([
		db
			.select({ postId: likes.postId, count: sql<number>`count(*)` })
			.from(likes)
			.where(inArray(likes.postId, postIds))
			.groupBy(likes.postId),
		db
			.select({ postId: comments.postId, count: sql<number>`count(*)` })
			.from(comments)
			.where(inArray(comments.postId, postIds))
			.groupBy(comments.postId),
	]);

	// Query 3: which of these posts the requesting user has liked.
	const likedPostIds = new Set<string>();
	if (userId) {
		const userLikes = await db
			.select({ postId: likes.postId })
			.from(likes)
			.where(and(inArray(likes.postId, postIds), eq(likes.userId, userId)));
		for (const row of userLikes) {
			if (row.postId) likedPostIds.add(row.postId);
		}
	}

	// Build lookup maps. likes.postId is nullable (comment-likes have no postId) but the
	// inArray filter means only non-null postIds matching our list appear in likeCounts.
	const likeCountMap = new Map<string, number>();
	for (const r of likeCounts) {
		if (r.postId) likeCountMap.set(r.postId, Number(r.count ?? 0));
	}

	const commentCountMap = new Map<string, number>();
	for (const r of commentCounts) {
		commentCountMap.set(r.postId, Number(r.count ?? 0));
	}

	return new Map(
		postIds.map((id) => [
			id,
			{
				likeCount: likeCountMap.get(id) ?? 0,
				commentCount: commentCountMap.get(id) ?? 0,
				isLiked: likedPostIds.has(id),
			},
		]),
	);
}
