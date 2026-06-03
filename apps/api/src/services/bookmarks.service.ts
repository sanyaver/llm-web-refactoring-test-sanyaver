import { and, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "../db";
import { getPostCountsBatch } from "./post-counts";
import { generateId } from "./utils";

const { bookmarks, posts, users } = schema;

/**
 * Toggle bookmark for a post (create if not exists, delete if exists)
 */
export async function toggleBookmark(postId: string, userId: string) {
	const post = await db.select().from(posts).where(eq(posts.id, postId)).get();

	if (!post) {
		throw new Error("Post not found");
	}

	const existingBookmark = await db
		.select()
		.from(bookmarks)
		.where(and(eq(bookmarks.postId, postId), eq(bookmarks.userId, userId)))
		.get();

	if (existingBookmark) {
		await db.delete(bookmarks).where(eq(bookmarks.id, existingBookmark.id));
		return { bookmarked: false };
	} else {
		await db.insert(bookmarks).values({
			id: generateId(),
			postId,
			userId,
		});
		return { bookmarked: true };
	}
}

/**
 * Get bookmark status for a single post
 */
export async function getBookmarkStatus(postId: string, userId: string) {
	const bookmark = await db
		.select()
		.from(bookmarks)
		.where(and(eq(bookmarks.postId, postId), eq(bookmarks.userId, userId)))
		.get();

	return { bookmarked: !!bookmark };
}

/**
 * Get all bookmarked posts for a user with pagination.
 *
 * Before fix: 4N+1 queries (1 bookmark list + per item: 1 post fetch + 3 count queries).
 * After fix:  5 queries total regardless of page size
 *   (1 bookmarks + 1 posts batch + 3 count batch via getPostCountsBatch).
 */
export async function getBookmarkedPosts(
	userId: string,
	requesterId?: string,
	limit = 20,
	offset = 0,
) {
	// 1 query: get bookmarked post IDs in bookmark-creation order
	const bookmarkedItems = await db
		.select({
			postId: bookmarks.postId,
			bookmarkedAt: bookmarks.createdAt,
		})
		.from(bookmarks)
		.where(eq(bookmarks.userId, userId))
		.orderBy(desc(bookmarks.createdAt))
		.limit(limit)
		.offset(offset);

	if (bookmarkedItems.length === 0) {
		return [];
	}

	const postIds = bookmarkedItems.map((b) => b.postId);

	// 1 query: fetch all post bodies + authors at once (was: 1 query per bookmark)
	const postRows = await db
		.select({
			id: posts.id,
			content: posts.content,
			createdAt: posts.createdAt,
			updatedAt: posts.updatedAt,
			author: {
				id: users.id,
				username: users.username,
				displayName: users.displayName,
				avatarUrl: users.avatarUrl,
			},
		})
		.from(posts)
		.leftJoin(users, eq(posts.authorId, users.id))
		.where(inArray(posts.id, postIds));

	// 3 queries: batch counts for all posts (was: 3 queries per bookmark)
	const countsMap = await getPostCountsBatch(postIds, requesterId);

	// inArray does not preserve order — rebuild using bookmark order
	const postMap = new Map(postRows.map((p) => [p.id, p]));

	return bookmarkedItems
		.map(({ postId }) => {
			const post = postMap.get(postId);
			if (!post) return null;
			return {
				...post,
				...(countsMap.get(postId) ?? { likeCount: 0, commentCount: 0, isLiked: false }),
			};
		})
		.filter((p): p is NonNullable<typeof p> => p !== null);
}
