import { describe, expect, it } from "vitest";
import { createTestFollow, createTestPost, createTestUser } from "../../tests/helpers";
import { getUser, updateProfile } from "./users.service";

describe("UsersService", () => {
	describe("getUser", () => {
		it("returns user profile with zero counts for a new user", async () => {
			const user = await createTestUser({
				username: "profileuser",
				displayName: "Profile User",
			});

			const result = await getUser(user.username);

			expect(result.id).toBe(user.id);
			expect(result.username).toBe("profileuser");
			expect(result.displayName).toBe("Profile User");
			expect(result.followerCount).toBe(0);
			expect(result.followingCount).toBe(0);
			expect(result.postCount).toBe(0);
			expect(result.isFollowing).toBe(false);
		});

		it("returns correct follower and following counts", async () => {
			const target = await createTestUser();
			const follower1 = await createTestUser();
			const follower2 = await createTestUser();

			await createTestFollow(follower1.id, target.id);
			await createTestFollow(follower2.id, target.id);
			await createTestFollow(target.id, follower1.id); // target follows back follower1

			const result = await getUser(target.username);

			expect(result.followerCount).toBe(2);
			expect(result.followingCount).toBe(1);
		});

		it("returns correct post count", async () => {
			const user = await createTestUser();
			await createTestPost(user.id, "post 1");
			await createTestPost(user.id, "post 2");
			await createTestPost(user.id, "post 3");

			const result = await getUser(user.username);

			expect(result.postCount).toBe(3);
		});

		it("sets isFollowing true when requester follows the user", async () => {
			const target = await createTestUser();
			const requester = await createTestUser();

			await createTestFollow(requester.id, target.id);

			const result = await getUser(target.username, requester.id);

			expect(result.isFollowing).toBe(true);
		});

		it("sets isFollowing false when requester does not follow", async () => {
			const target = await createTestUser();
			const requester = await createTestUser();

			const result = await getUser(target.username, requester.id);

			expect(result.isFollowing).toBe(false);
		});

		it("sets isFollowing false when requester is the user themselves", async () => {
			const user = await createTestUser();

			const result = await getUser(user.username, user.id);

			expect(result.isFollowing).toBe(false);
		});

		it("returns numeric counts, not strings", async () => {
			const user = await createTestUser();
			await createTestPost(user.id);

			const result = await getUser(user.username);

			expect(typeof result.followerCount).toBe("number");
			expect(typeof result.followingCount).toBe("number");
			expect(typeof result.postCount).toBe("number");
		});

		it("throws for non-existent user", async () => {
			await expect(getUser("nonexistent")).rejects.toThrow("User not found");
		});
	});

	describe("updateProfile", () => {
		it("updates displayName", async () => {
			const user = await createTestUser({ displayName: "Old Name" });

			await updateProfile({ userId: user.id, displayName: "New Name" });

			const updated = await getUser(user.username);
			expect(updated.displayName).toBe("New Name");
		});

		it("updates bio", async () => {
			const user = await createTestUser();

			await updateProfile({ userId: user.id, bio: "My new bio" });

			const updated = await getUser(user.username);
			expect(updated.bio).toBe("My new bio");
		});

		it("updates avatarUrl", async () => {
			const user = await createTestUser();

			await updateProfile({ userId: user.id, avatarUrl: "https://example.com/avatar.png" });

			const updated = await getUser(user.username);
			expect(updated.avatarUrl).toBe("https://example.com/avatar.png");
		});

		it("only updates provided fields — omitted fields are unchanged", async () => {
			const user = await createTestUser({ displayName: "Keep This" });
			await updateProfile({ userId: user.id, bio: "Setting bio" });

			const updated = await getUser(user.username);
			expect(updated.displayName).toBe("Keep This");
			expect(updated.bio).toBe("Setting bio");
		});

		it("is a no-op when no fields are provided", async () => {
			const user = await createTestUser({ displayName: "Unchanged" });

			await updateProfile({ userId: user.id });

			const unchanged = await getUser(user.username);
			expect(unchanged.displayName).toBe("Unchanged");
		});
	});
});
