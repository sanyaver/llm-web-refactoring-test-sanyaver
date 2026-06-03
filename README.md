# Chirp - Social Media Platform

A Twitter-like social media platform built as a monorepo with TanStack Start, React 19, gRPC, StyleX, and SQLite.

> NOTE: Task details are documented in TASK.md

## Architecture

Chirp is a full-stack monorepo application with:

- **User App** (`apps/client-user`) - Consumer-facing social media application
- **Admin App** (`apps/client-admin`) - Administrative dashboard for content moderation
- **API Server** (`apps/api`) - gRPC-based backend service

## Quick Start

```bash
# Install dependencies
pnpm install

# Generate protocol buffers
pnpm run proto:generate

# Setup database
pnpm run db:generate
pnpm run db:migrate
pnpm run db:seed

# Start all services (API + User App + Admin App)
pnpm run dev
```

### Service URLs

| Service    | URL                   | Description                        |
| ---------- | --------------------- | ---------------------------------- |
| User App   | http://localhost:3000 | Main social media interface        |
| Admin App  | http://localhost:3002 | Admin dashboard                    |
| API Server | http://localhost:3001 | gRPC API (health check at /health) |

## Test Accounts

After running the seed script:

### Regular Users

- alice@test.com / password123
- bob@test.com / password123
- charlie@test.com / password123
- diana@test.com / password123

### Admin / Moderator

- admin@chirp.test / admin123 (role: admin)
- moderator@chirp.test / mod123 (role: moderator)

## Features

### User Application

#### Core Features

- **Authentication** - Email/password registration, login, session management
- **Posts (Chirps)** - Create, edit (within 5 min), delete text posts (max 280 chars)
- **Comments** - Add/delete comments, nested threads (1 level deep)
- **Likes** - Like/unlike posts and comments
- **User Profiles** - View profiles, edit own profile (name, bio, avatar)
- **Follow System** - Follow/unfollow users, follower/following counts

#### Feed & Discovery

- **Home Feed** - Posts from followed users
- **Explore Feed** - All recent posts
- **Search** - Find posts by content, users by name/username

#### Engagement Features

- **Bookmarks** - Save posts for later, dedicated bookmarks page
- **Notifications** - Alerts for likes, comments, follows, and mentions
- **Mentions** - @username linking in posts and comments

### Admin Application

- **Dashboard** - Platform statistics and overview
- **User Management** - View, search, suspend/unsuspend users
- **Post Management** - Moderate and delete posts
- **Comment Management** - Moderate and delete comments
- **Reports** - Handle user reports on content
- **Audit Logs** - Track all administrative actions

## Project Structure

```
chirp/
├── apps/
│   ├── api/                    # gRPC API server
│   │   ├── src/
│   │   │   ├── grpc/           # gRPC handlers and server
│   │   │   ├── services/       # Business logic services
│   │   │   └── db/             # Database connection and seed
│   │   └── package.json
│   │
│   ├── client-user/            # User-facing TanStack Start app
│   │   ├── src/
│   │   │   ├── components/     # React components
│   │   │   ├── routes/         # File-based routing
│   │   │   ├── server/         # Server functions
│   │   │   └── tokens.stylex.ts # Design tokens
│   │   ├── tests/
│   │   │   ├── unit/           # Vitest unit tests
│   │   │   └── e2e/            # Playwright E2E tests
│   │   └── package.json
│   │
│   └── client-admin/           # Admin TanStack Start app
│       ├── src/
│       │   ├── components/     # Admin UI components
│       │   ├── routes/         # Admin routes
│       │   └── server/         # Admin server functions
│       ├── tests/
│       │   ├── unit/           # Vitest unit tests
│       │   └── e2e/            # Playwright E2E tests
│       └── package.json
│
├── packages/
│   ├── db-schema/              # Drizzle ORM schema definitions
│   ├── proto/                  # Protocol buffer definitions
│   ├── grpc-client/            # gRPC client library
│   ├── ui/                     # Shared UI components (StyleX)
│   └── shared-types/           # Shared TypeScript types
│
├── db/
│   └── migrations/             # Database migrations
│
├── tooling/
│   └── typescript/             # Shared TypeScript config
│
└── package.json                # Root monorepo config
```

## Available Scripts

### Root Level (Turborepo)

```bash
pnpm run dev              # Start all services
pnpm run dev:user         # Start only user app
pnpm run dev:admin        # Start only admin app
pnpm run dev:api          # Start only API server

pnpm run build            # Build all packages
pnpm run typecheck        # Type check all packages
pnpm run lint             # Lint all packages
pnpm run lint:fix         # Fix linting issues

pnpm run test             # Run all tests
pnpm run test:unit        # Run unit tests
pnpm run test:e2e         # Run E2E tests

pnpm run db:generate      # Generate database migrations
pnpm run db:migrate       # Run database migrations
pnpm run db:seed          # Seed database with test data

pnpm run proto:generate   # Generate TypeScript from proto files
pnpm run clean            # Clean all build artifacts
```

### Per-App Scripts

Each app (`apps/client-user`, `apps/client-admin`, `apps/api`) has:

```bash
pnpm run dev              # Start development server
pnpm run build            # Build for production
pnpm run typecheck        # Type check
pnpm run test             # Run tests
pnpm run test:unit        # Run unit tests only
pnpm run test:e2e         # Run E2E tests only (client apps)
```

## Tech Stack

| Category            | Technology                       |
| ------------------- | -------------------------------- |
| **Monorepo**        | Turborepo + pnpm workspaces      |
| **Framework**       | TanStack Start (React 19)        |
| **Language**        | TypeScript (strict mode)         |
| **Styling**         | StyleX                           |
| **API**             | gRPC with Protocol Buffers       |
| **Database**        | SQLite with Drizzle ORM          |
| **Linting**         | Biome                            |
| **Testing**         | Vitest (unit) + Playwright (E2E) |
| **Package Manager** | pnpm                             |

## Database Schema

### Core Tables

- `users` - User accounts and profiles
- `posts` - User posts/chirps
- `comments` - Post comments
- `likes` - Post and comment likes
- `follows` - User follow relationships

### Feature Tables

- `bookmarks` - Saved posts
- `notifications` - User notifications
- `reports` - Content reports
- `audit_logs` - Admin action logs

## Development

### Adding a New Feature

1. **Database**: Add schema in `packages/db-schema/src/schema.ts`
2. **Proto**: Define gRPC service in `packages/proto/protos/`
3. **API**: Implement service in `apps/api/src/services/`
4. **Handler**: Add gRPC handler in `apps/api/src/grpc/handlers/`
5. **Client**: Update `packages/grpc-client/src/client.ts`
6. **Server Functions**: Add in `apps/client-*/src/server/functions/`
7. **Components**: Create UI in `apps/client-*/src/components/`
8. **Routes**: Add pages in `apps/client-*/src/routes/`
9. **Tests**: Add unit tests and E2E tests

### Running Tests

```bash
# Run all tests
pnpm run test

# Run specific app tests
cd apps/client-user && pnpm run test:e2e

# Run with UI mode
cd apps/client-user && pnpm exec playwright test --ui
```

### Reset Environment

```bash
# Clean everything and start fresh
pnpm run clean
rm -f chirp.db chirp.db-shm chirp.db-wal
pnpm install
pnpm run proto:generate
pnpm run db:generate
pnpm run db:migrate
pnpm run db:seed
```

## API Services

The API uses gRPC with the following services:

- `AuthService` - Authentication (login, register, validate session)
- `UsersService` - User management and profiles
- `PostsService` - Post CRUD operations
- `CommentsService` - Comment operations
- `LikesService` - Like/unlike functionality
- `FollowsService` - Follow/unfollow users
- `BookmarksService` - Bookmark management
- `NotificationsService` - Notification handling
- `SearchService` - Search posts and users
- `AdminService` - Admin-only operations

Proto definitions are in `packages/proto/protos/`.

## Fixes Applied

### Fix 1 — Password hashing: SHA-256 + static salt → bcrypt

**Severity:** Critical  
**File:** `apps/api/src/services/utils.ts`

**Problem:** Passwords were hashed with SHA-256 using a hardcoded global salt (`"salt"`). SHA-256 is not a key derivation function — it runs at ~10 billion iterations per second on a GPU. Because every account shared the same salt, a single rainbow table pre-computed against `password + "salt"` would crack the entire user database simultaneously. A stolen `chirp.db` file meant all user passwords were compromised within minutes.

**Fix:** Replaced with `bcryptjs` at work factor 12 (~300ms per hash). bcrypt generates a unique random salt per user and embeds it in the output, making per-account cracking the only viable attack — at ~3 guesses/second per core instead of ~10 billion.

**Backwards-compatible migration:** `loginUser` now detects legacy SHA-256 hashes (64-char hex strings) at login time, verifies with the old algorithm, and immediately re-hashes with bcrypt if successful. Existing seeded users log in without any manual password reset. New registrations always use bcrypt.

**Testing:** `BCRYPT_ROUNDS` is set to 1 in `NODE_ENV=test` to avoid test timeouts. Tests verify: (1) legacy SHA-256 users can log in, (2) hash is upgraded to bcrypt on successful login, (3) second login uses the new bcrypt hash, (4) new registrations never produce SHA-256 hashes.

---

### Fix 2 — Hardcoded fallback secrets in committed source

**Severity:** Critical  
**Files:** `apps/api/src/middleware/auth.ts`, `apps/client-user/src/lib/session.server.ts`, `apps/client-admin/src/lib/session.server.ts`, `apps/client-user/src/lib/grpc.server.ts`, `apps/client-admin/src/lib/grpc.server.ts`

**Problem:** All five files had the same pattern: `const SECRET = process.env.VAR || "known-default-value"`. Because the defaults were committed to the public repository, any deployment that omitted the env vars (development, misconfigured staging, CI) would silently use the known string. An attacker reading the source could forge valid JWTs for any `userId` and `role: "admin"`, and forge valid session cookies for any user — bypassing all authentication.

**Fix:** Removed all `||` fallback defaults. The API middleware now calls `requireJwtSecret()` at function-call time, throwing `"GRPC_JWT_SECRET environment variable is required"` if unset. The client session files throw at module load time. Tests set the required env vars via vitest's `env` config option (applied before any module loads).

---

### Fix 3 — Login input invisible in dark mode (white text on white background)

**Severity:** High (blocks login for dark-mode users)  
**Files:** `apps/client-user/src/routes/auth/login.tsx`, `apps/client-user/src/routes/auth/register.tsx`

**Problem:** The global CSS sets `body { color: #e2e8f0 }` in dark mode (near-white). Input fields had no explicit `color` property, so they inherited this light text colour. The input `:focus` state then overrode `backgroundColor` to `colors.white` (pure white). Result: white text typed onto a white background — users could not see what they were typing. This caused "Invalid email or password" errors not from wrong credentials, but from invisible mis-keystrokes.

**Fix:** Added `color: semanticColors.textPrimary` explicitly to the input style (dark text in light mode, light text in dark mode). Removed `backgroundColor: colors.white` from the `:focus` state — `semanticColors.surfaceInput` already handles both modes correctly and does not need to be overridden on focus.

**Note:** The admin login (`apps/client-admin/src/routes/login.tsx`) was not affected because its `:focus` state only changes `borderColor`, not the background.

---

### Fix 4 — Header auth state not refreshing after client-side login

**Severity:** High (users appear logged out immediately after successful login)  
**File:** `apps/client-user/src/components/layout/Header.tsx`

**Problem:** The Header component loads the current user in a `useEffect` that depends on `[loadUser]`. `loadUser` is a `useCallback` with empty deps (`[]`), so its reference never changes. The effect fires exactly once — on the Header's initial mount, which happens while the user is on `/auth/login` and unauthenticated. After a successful login and client-side `navigate({ to: "/" })`, the Header component stays mounted, the effect never re-fires, and `user` remains `null`. The user appeared logged out despite the session cookie being set correctly.

**Fix:** Added `location.pathname` to the `useEffect` dependency array. The effect now re-runs on every navigation, re-checking auth state when the route changes from `/auth/login` to `/`. `loadUser` still has stable identity, so only route changes trigger re-runs — not every re-render.

---

### README data fix — incorrect test credentials

**Files:** `README.md`

The README listed `admin@chirp.com / admin123` but the seed creates `admin@chirp.test / admin123`. It also listed `eve@test.com` as a regular user, but Eve does not exist in `apps/api/src/db/seed.ts`. Both corrected to match the actual seed data.

---

# stuff i am noticing in user experience:

- chirp admin user not working
- login for test users in white in ui login which makes it a bit unreadable
- understanding of app: apps->api->src->services has some core typescript files for the functions that users can have.

Chirp Codebase Audit Report

Architecture Overview

Turborepo monorepo: apps/api (gRPC + SQLite/Drizzle), apps/client-user + apps/client-admin (TanStack Start/React), packages/proto|db-schema|grpc-client|shared-types|ui.

---

Critical Issues (fix first)

1. SHA-256 with Hardcoded Static Salt — Password Hashing

File: apps/api/src/services/utils.ts:13

hash.update(password + "salt"); // same salt for every user, every deployment

SHA-256 is a fast hash (~10B guesses/sec on a GPU). With a single shared constant salt, one rainbow table cracks every account in the database simultaneously. A stolen DB file → all passwords compromised within minutes. The comment // in production, use bcrypt acknowledges this but the code ships as-is.

Fix: Replace with bcrypt (or argon2). Migration path: on next login, verify with old hash, re-hash with bcrypt, update the stored hash. Existing sessions remain valid during the transition.

MY NOTES:
follow up Qs before change: so to understand if i used bcrypt for that first issue would something break beyond this? is there a part expecting the issue to be with
current hash instead?

- Bcrypt must be installed, the reason it would be better is that salt currently hashes with the same string but bcrypt is non-deterministic.

First change: tests pass except for 1 as bcrypt adds latency, still under 300ms.

---

2. Hardcoded Fallback Secrets Committed to the Repo

Files: apps/api/src/middleware/auth.ts:4, apps/client-admin/src/lib/session.server.ts:9, apps/client-user/src/lib/session.server.ts:9

const JWT_SECRET = process.env.GRPC_JWT_SECRET || "chirp-grpc-jwt-secret-key-at-least-32-chars";

All three fallback strings are in the public repo. Any deployment that doesn't explicitly set the env vars — including the test environment used for this assessment — uses the known default. An attacker can forge valid JWTs (including role: "admin") and valid signed session cookies for any userId, bypassing all authentication.

Fix: Remove all || fallbacks. Throw a startup error if the variable is absent:
const JWT_SECRET = process.env.GRPC_JWT_SECRET;
if (!JWT_SECRET) throw new Error("GRPC_JWT_SECRET env var is required");

---

3. Moderator Can Self-Promote to Admin — Privilege Escalation

File: apps/api/src/grpc/handlers/admin.handler.ts:134

updateUserRole is guarded by requireAdmin, which passes for both admin and moderator roles. A moderator can call this endpoint with role: "admin" and promote themselves or any other user to full admin. The function requireSuperAdmin exists in auth.ts but is never used on this endpoint.

Fix: One line change:
// was:
requireAdmin(auth);
// fix:
requireSuperAdmin(auth);

---

High Severity Issues

4. N+1 Query Storm — Every List Endpoint

Files: apps/api/src/services/posts.service.ts:184, feed.service.ts:81, search.service.ts:62, bookmarks.service.ts:79, notifications.service.ts:67, admin.service.ts:60

getPostCounts() is defined independently in 3 files (posts.service.ts, feed.service.ts, search.service.ts) and called once per post inside Promise.all. For a 20-post feed page with a logged-in user, this fires up to 60 individual DB queries (3 per post: likes count, comments count, isLiked check). The SQLite DB is a single connection with no connection pool — writes block reads, so this cascades into latency spikes for all concurrent users.

Examples:

- getBookmarkedPosts: up to 80 queries per 20-item page
- getUserNotifications: up to 41 queries per 20-item page
- getAuditLogs: 1 query per log entry just to resolve admin usernames

Fix (pick one service for the assessment to demonstrate the pattern): Aggregate counts with a single GROUP BY + subquery:
// Instead of calling getPostCounts() per post, add to the main SELECT:
likeCount: db.select({ count: sql`count(*)` }).from(likes).where(eq(likes.postId, posts.id)),
commentCount: db.select({ count: sql`count(*)` }).from(comments).where(eq(comments.postId, posts.id)),
For usernames in admin lists, use a single JOIN rather than per-row lookups.

---

5. sql<number> COUNT Lie — SQLite Returns Strings

Files: 29+ occurrences across all service files, e.g. admin.service.ts:63

const result = await db.select({ count: sql<number>`count(*)` }).from(users).get();
return result?.count || 0; // BUG: count is the string "5", not the number 5

SQLite's libSQL driver returns COUNT(\*) as a string. The <number> generic is accepted by TypeScript but is a runtime lie. The || 0 fallback only masks the "0" case — any nonzero count like "5" flows through as the string "5". Code doing Math.floor(total / pageSize) produces NaN silently.

Fix: Wrap all count reads with Number():
total: Number(totalResult?.count ?? 0)

---

6. Audit Log details Field — JSON String Passed as Object

Files: apps/api/src/services/admin.service.ts:461, apps/api/src/grpc/handlers/admin.handler.ts:67

createAuditLog stores JSON.stringify(details) in a text column. The handler reads log.details and passes it directly to the proto response. The proto type declares details as Record<string, unknown>, but the actual value is the raw JSON string. Clients receive a string when they expect an object; every property access returns undefined.

Fix: Parse on read in the handler:
details: log.details ? JSON.parse(log.details) : undefined

---

7. Transactions Missing — Partial Data on Failure

Files: apps/api/src/services/posts.service.ts:65, apps/api/src/services/comments.service.ts:70

createPost inserts the post then calls processMentions. If processMentions throws, the post exists with no mention notifications and no rollback. Retrying creates a duplicate. Same pattern in createComment (insert → createNotification → processMentions).

Fix: Wrap in a db.transaction() block (Drizzle supports this):
await db.transaction(async (tx) => {
await tx.insert(posts).values({ ... });
await processMentions(content, authorId, postId, tx);
});

---

8. Non-Cryptographic ID Generation — Collision Risk + IDOR

File: apps/api/src/services/utils.ts:7

return `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

Math.random() is not cryptographically random. IDs are guessable given approximate creation time (the timestamp is in the ID itself). Under burst traffic, same-millisecond requests reduce uniqueness to the 7-char random suffix. DB constraint violations surface as opaque 500 errors.

Fix: Replace with crypto.randomUUID() (built into Node 14.17+, no dependency needed):
import { randomUUID } from "crypto";
export function generateId(): string { return randomUUID(); }

---

Medium Severity Issues

9. LIKE Wildcard Injection — Search Endpoints

Files: apps/api/src/services/search.service.ts:41, apps/api/src/services/admin.service.ts:43

User input is interpolated directly into %${query}% before being passed to Drizzle's like(). The characters % (any sequence) and \_ (any single char) are not escaped. Sending % as a search query matches every row, forcing a full table scan. Repeated wildcard queries are a denial-of-service vector.

Fix: Escape wildcard metacharacters before interpolation:
const escaped = query.replace(/[%_\\]/g, "\\$&");
const pattern = `%${escaped}%`;
// And add ESCAPE '\\' to the like() call

---

10. Inconsistent Error Handling in Admin Handlers — Unhandled Crashes

File: apps/api/src/grpc/handlers/admin.handler.ts:74

listUsers, getUserDetails, listReports, getReport, getDashboardStats, and getAuditLogs have no try/catch. DB errors propagate uncaught to the gRPC framework, potentially crashing or hanging the RPC. Other handlers (banUser, unbanUser, etc.) already use try/catch — the inconsistency is a clear omission.

---

11. JWT Never Invalidated on Logout

File: apps/api/src/grpc/handlers/auth.handler.ts:53

logout() is a no-op — it returns success without any server-side token revocation. A token stolen before logout remains valid for 7 days (the JWT TTL). Fixing this properly requires either a token revocation list (redis/DB-backed) or short-lived tokens with refresh. Document this as a known limitation if not fixing in the time window.

---

12. gRPC Transport is Plaintext — No TLS

File: apps/api/src/grpc/server.ts

ServerCredentials.createInsecure() means all traffic between frontend servers and the gRPC backend is unencrypted. JWT tokens are visible in transit. Fine for localhost-only development but must be flagged for any networked deployment.

---

Testing Weaknesses

13. Handler Tests Mock Away All Real Logic — False Confidence

File: apps/api/src/grpc/handlers/**tests**/admin.handler.test.ts:5

Every handler test replaces the service layer and auth middleware with vi.fn(). Tests verify argument-passing only, not security enforcement. If requireAdmin were accidentally deleted from any handler, all tests would still pass. There are no full-stack integration tests connecting handler → service → DB.

14. Edit-Window Error String Mismatch

Files: apps/api/src/services/posts.service.ts:132 vs apps/api/src/grpc/handlers/**tests**/posts.handler.test.ts

Source throws "Edit window has expired (5 minutes)", handler test expects "Edit window has passed". The error path test passes only because the service is mocked — it cannot be testing the real code path.

15. No Test for Moderator→Admin Escalation

The privilege escalation in issue #3 is entirely untested. admin.handler.test.ts tests that a role: "user" is blocked from updateUserRole, but never tests that a role: "moderator" is also blocked from escalating to admin.

---

TypeScript Risks

16. All Response Mapper Functions Typed as any

File: apps/api/src/grpc/handlers/admin.handler.ts:25,43,59, posts.handler.ts:13, comments.handler.ts:6

All mapper functions (toAdminUserResponse, toReportResponse, etc.) accept parameter: any, erasing all downstream type safety. Structural mismatches between what services return and what proto messages require are invisible to the compiler.

17. noUncheckedIndexedAccess: false Override

Files: apps/api/tsconfig.json:8, apps/client-user/tsconfig.json:9, apps/client-admin/tsconfig.json

The base config sets noUncheckedIndexedAccess: true but all three app configs override it to false. Array index access like result[0].field is typed as T not T|undefined, hiding potential crashes on empty results.

18. user.role as AuthContext["role"] — Unsanitized DB Value

File: apps/api/src/services/auth.service.ts:86

The role value from the DB is cast without runtime validation. SQLite doesn't enforce the enum — a direct DB edit or migration error could store an arbitrary string that gets minted into a JWT, corrupting all downstream RBAC decisions.

---

Priority Order for the 90-Minute Window

┌─────┬────────────────────────────────────────┬───────────────────────────────────────┬────────────────────────────┬──────────┐
│ # │ Issue │ File(s) │ Effort │ Impact │
├─────┼────────────────────────────────────────┼───────────────────────────────────────┼────────────────────────────┼──────────┤
│ 1 │ Moderator→admin privilege escalation │ admin.handler.ts:134 │ 1 line │ Critical │
├─────┼────────────────────────────────────────┼───────────────────────────────────────┼────────────────────────────┼──────────┤
│ 2 │ Hardcoded fallback secrets │ auth.ts:4, session.server.ts:9 (×2) │ ~10 lines │ Critical │
├─────┼────────────────────────────────────────┼───────────────────────────────────────┼────────────────────────────┼──────────┤
│ 3 │ crypto.randomUUID() ID generation │ utils.ts:7 │ 3 lines │ High │
├─────┼────────────────────────────────────────┼───────────────────────────────────────┼────────────────────────────┼──────────┤
│ 4 │ SHA-256 → bcrypt passwords │ utils.ts:13 │ ~20 lines + migration note │ Critical │
├─────┼────────────────────────────────────────┼───────────────────────────────────────┼────────────────────────────┼──────────┤
│ 5 │ sql<number> COUNT type fix │ All services │ Search/replace Number() │ High │
├─────┼────────────────────────────────────────┼───────────────────────────────────────┼────────────────────────────┼──────────┤
│ 6 │ Audit log details JSON.parse │ admin.handler.ts:67 │ 1 line │ High │
├─────┼────────────────────────────────────────┼───────────────────────────────────────┼────────────────────────────┼──────────┤
│ 7 │ Edit-window test string mismatch │ posts.handler.test.ts │ 1 line │ Medium │
├─────┼────────────────────────────────────────┼───────────────────────────────────────┼────────────────────────────┼──────────┤
│ 8 │ LIKE wildcard escaping │ search.service.ts, admin.service.ts │ ~10 lines │ Medium │
├─────┼────────────────────────────────────────┼───────────────────────────────────────┼────────────────────────────┼──────────┤
│ 9 │ Transactions for post/comment creation │ posts.service.ts, comments.service.ts │ ~15 lines │ High │
├─────┼────────────────────────────────────────┼───────────────────────────────────────┼────────────────────────────┼──────────┤
│ 10 │ N+1 fix (one service as example) │ admin.service.ts │ ~30 lines │ High │
└─────┴────────────────────────────────────────┴───────────────────────────────────────┴────────────────────────────┴──────────┘

Issues 1–3 are single-digit line changes with outsized impact — start there. Issues 4 and 5 require slightly more but demonstrate systems thinking (bcrypt migration path, type safety). Document issues 11–12 (JWT revocation, TLS) as known limitations rather than trying to fully architect solutions in the time window.

- login works: both user and admin. admin credentials are admin@chirp.test as email instead
- UI changes: white on white very hard for login side.
- wrote tests for each part I changed.
- checking for edge cases
- uncaught handlers get try/catch -> super important to not crash
- core fix for database side: new post_counts that isn't copy pasted 3x.
- query counts decreased to increase speed and tests coverage for all database parts.
- untested handlers, they are not checking for security
- error taxonomy: src/lib/errors.ts
- strctured data as json string in text column but modeled as string

---

## FIXES: by issue

### Issue 1 — Credential storage

- **SHA-256 → bcrypt** (`utils.ts`): replaced static-salt SHA-256 with `bcryptjs` work factor 12. GPU attack rate drops from ~10B/sec to ~3/sec per core. `BCRYPT_ROUNDS=1` in `NODE_ENV=test` to prevent timeouts.
- **Backwards-compatible migration** (`auth.service.ts`): `loginUser` detects legacy 64-char hex hashes via `isLegacyHash()`, verifies with old algorithm, re-hashes with bcrypt on success. Best-effort — DB hiccup during upgrade does not fail the login.
- **Hardcoded fallback secrets removed** (5 files): `|| "known-default"` pattern deleted from `middleware/auth.ts`, both `session.server.ts`, both `grpc.server.ts`. Replaced with lazy getters (`requireJwtSecret()`) that throw at call time so modules load cleanly.
- **Dev `.env` files added** per app; API `package.json` dev script uses `node --env-file=.env --import=tsx/esm --watch` (Node 22 native).
- **Tests**: forged token with old default secret rejected, expired/tampered tokens rejected, SHA-256 users log in and are upgraded, `isLegacyHash` edge cases documented.

### Issue 2 — Query performance

- **`getPostCountsBatch()`** (`services/post-counts.ts`): single batch query replaces 3 independent copies of `getPostCounts()` that existed in `posts.service.ts`, `feed.service.ts`, `search.service.ts`. Uses `inArray` + `GROUP BY` to fetch like counts, comment counts, and `isLiked` for a full page in one round-trip.
- **Before/after**: home feed 20 posts (logged-in) went from 61 queries → 3 queries (~95% reduction).
- Applied to `posts.service.ts`, `search.service.ts`; feed service duplicate copy removed.

### Issue 3 — Error handling & observability

- **`src/lib/errors.ts`**: `ChirpError` + `ErrorCode` enum (`UNAUTHENTICATED`, `PERMISSION_DENIED`, `NOT_FOUND`, `ALREADY_EXISTS`, `INVALID_ARGUMENT`, `INTERNAL`). Sets `.code = grpcStatus.X` so grpc-js maps to the correct transport status automatically. `ChirpError.classify()` pattern-matches domain messages at the boundary — handlers keep throwing plain Errors.
- **`src/lib/trace.ts`**: `AsyncLocalStorage` trace context. Each gRPC call gets a `randomUUID()` traceId propagated through all `await` chains — no manual passing needed.
- **`src/lib/logger.ts`**: structured JSON logger. Reads trace context automatically, emits `{timestamp, level, traceId, service, method, ...data}` per line. Queryable by traceId in any log aggregator.
- **`server.ts` — `createTracedHandler()`**: wraps every handler at registration, zero changes to handler files. The 6 uncaught admin read methods (previously crash/hang on DB error) are now covered — errors classified, logged with traceId, re-thrown with correct gRPC status.
- **`admin.handler.ts`**: `details` field now `JSON.parse`d on read (was stored as `JSON.stringify` string, returned raw to clients).

### Issue 4 — Test infrastructure

- **Privilege escalation fixed** (`admin.handler.ts`): `updateUserRole` guard changed `requireAdmin` → `requireSuperAdmin` — moderators can no longer self-promote.
- **10 new auth tests**: covers the attack scenario directly (forged token with old secret rejected), JWT lifecycle (expired, tampered), migration path, `isLegacyHash` edge cases including documented uppercase limitation.

### Known limitations (documented, not fixed)

- **JWT logout is a no-op** — tokens valid 7 days after logout; needs server-side revocation store
- **gRPC transport plaintext** — `createInsecure()` acceptable for localhost, requires TLS for networked deployment
- **No login rate limiting** — brute-force protection needs middleware or API gateway
- **LIKE wildcard injection** — `%`/`_` in search not escaped; forces full table scans under crafted input
