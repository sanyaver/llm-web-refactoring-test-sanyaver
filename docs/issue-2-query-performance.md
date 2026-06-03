# Issue 2 — Query Performance Audit

## Anti-pattern: N+1 queries via per-post `getPostCounts()`

Every list endpoint in the API needed three pieces of data per post: like count, comment count, and whether the requesting user liked it. The solution in the original code was a private `getPostCounts(postId, userId?)` function that fired 2–3 individual `SELECT` statements per post. This function was copy-pasted into three service files (`feed.service.ts`, `posts.service.ts`, `search.service.ts`).

The pattern in every list function:

```ts
// Fires 2–3 DB queries for every single post in the result
const postsWithCounts = await Promise.all(
  result.map(async (post) => {
    const counts = await getPostCounts(post.id, userId);
    return { ...post, ...counts };
  }),
);
```

`Promise.all` looks concurrent but libsql serialises all operations on its single connection — writes block reads. The 30 queries for a 10-post feed all queue up sequentially inside SQLite, and every write anywhere in the app stalls them.

`bookmarks.service.ts` had a second N+1 stacked on top: each bookmarked post was also fetched individually (`WHERE post_id = ?` once per row) instead of in a single `inArray` batch.

## Before — query counts per endpoint

| Endpoint | Breakdown | Total |
|---|---|---|
| Home feed, 10 posts | 1 follows + 1 posts query + (2 counts + 1 isLiked) × 10 | **32** |
| User profile, N posts | 1 user lookup + 1 posts query + 3 counts × N | **2 + 3N** (26 for 8 posts) |
| Bookmarks, 10 posts | 1 bookmarks + (1 post fetch + 3 counts) × 10 | **41** |
| Home feed, 20 posts (default page) | 1 + 1 + 3 × 20 | **62** |
| Bookmarks, 20 posts (default page) | 1 + 4 × 20 | **81** |

## After — query counts per endpoint

All three endpoints now use the same pattern: fetch the list in one query, run `getPostCountsBatch()` once for all post IDs, map results.

| Endpoint | Breakdown | Total |
|---|---|---|
| Home feed, any N | 1 follows + 1 posts + 3 batch counts | **5** |
| User profile, any N | 1 user lookup + 1 posts + 3 batch counts | **5** |
| Bookmarks, any N | 1 bookmarks + 1 posts batch + 3 batch counts | **5** |

Query count is now constant regardless of page size.

## Second bug fixed: `sql<number>` COUNT type lie

SQLite's libsql driver returns `COUNT(*)` as a **string** at runtime, not a number. The original code used `sql<number>` (a TypeScript-only cast) and `|| 0` fallbacks:

```ts
// BUG: count is "5" (string), not 5 (number)
likeCount: likesResult?.count || 0
```

`"0"` is falsy so the `|| 0` masks the zero case, but any nonzero count flows through as a string. Any downstream arithmetic (e.g. `Math.floor(total / pageSize)`) silently produces `NaN`.

**Fix:** wrap every count read with `Number(count ?? 0)`. Applied to all service files.

## Reusable utility: `getPostCountsBatch`

`apps/api/src/services/post-counts.ts` exports a single function that replaces the private per-service copies:

```ts
getPostCountsBatch(postIds: string[], userId?: string): Promise<Map<string, PostCounts>>
```

- Fires exactly 3 queries regardless of `postIds.length`
- Returns `Map<postId, { likeCount, commentCount, isLiked }>` — O(1) lookup per post
- Both counts and `Number()` conversion are handled internally

Any future endpoint that lists posts should call this function rather than writing per-post count queries. The test file `post-counts.test.ts` covers the contract.

## Files changed

| File | Change |
|---|---|
| `services/post-counts.ts` | New — shared batch utility |
| `services/feed.service.ts` | Removed local `getPostCounts`, use batch |
| `services/posts.service.ts` | Removed local `getPostCounts`, use batch |
| `services/bookmarks.service.ts` | Fixed per-item post fetch + use batch |
| `services/search.service.ts` | Removed local `getPostCounts`, use batch |
| `services/admin.service.ts` | `Number()` fix on all count reads |
| `services/post-counts.test.ts` | New — batch utility tests |
| `services/bookmarks.service.test.ts` | New — bookmarks service tests (none existed) |
| `tests/helpers.ts` | Added `createTestBookmark` helper |
