import { beforeEach, vi } from "vitest";

// Mock the database module before any imports.
// Uses the real Drizzle migration SQL (db/migrations/) instead of manually
// maintained CREATE TABLE statements — schema changes from `pnpm db:generate`
// automatically apply to tests, so drift between schema.ts and test setup is
// impossible.
vi.mock("../src/db", async () => {
	const { drizzle } = await import("drizzle-orm/libsql");
	const { createClient } = await import("@libsql/client");
	const schema = await import("@chirp/db-schema");
	const { readFileSync } = await import("node:fs");
	const { resolve } = await import("node:path");
	const { fileURLToPath } = await import("node:url");

	const client = createClient({ url: ":memory:" });
	const db = drizzle(client, { schema });

	// Resolve the migrations directory relative to this setup file.
	// setup.ts lives at apps/api/tests/setup.ts; migrations are at db/migrations/.
	const migrationsDir = resolve(
		fileURLToPath(new URL("../../../db/migrations", import.meta.url)),
	);

	const journal = JSON.parse(
		readFileSync(resolve(migrationsDir, "meta/_journal.json"), "utf-8"),
	) as { entries: { tag: string }[] };

	for (const entry of journal.entries) {
		const sql = readFileSync(resolve(migrationsDir, `${entry.tag}.sql`), "utf-8");
		for (const stmt of sql
			.split("--> statement-breakpoint")
			.map((s) => s.trim())
			.filter(Boolean)) {
			await client.execute(stmt);
		}
	}

	return { db, schema, client };
});

// Clean all tables before each test so tests are fully isolated from each other.
// Delete in reverse dependency order (children before parents) to satisfy FK constraints.
beforeEach(async () => {
	const { client } = await import("../src/db");
	await (client as any).execute("DELETE FROM audit_logs");
	await (client as any).execute("DELETE FROM reports");
	await (client as any).execute("DELETE FROM notifications");
	await (client as any).execute("DELETE FROM bookmarks");
	await (client as any).execute("DELETE FROM follows");
	await (client as any).execute("DELETE FROM likes");
	await (client as any).execute("DELETE FROM comments");
	await (client as any).execute("DELETE FROM posts");
	await (client as any).execute("DELETE FROM users");
});
