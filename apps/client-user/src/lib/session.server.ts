import { useSession } from "@tanstack/react-start/server";

export interface SessionData {
	userId: string;
	username: string;
}

// Lazy getter: throws when a session is first used, not at module load.
// Module-level throws break TanStack Start server function registration.
function requireSessionSecret(): string {
	const secret = process.env.SESSION_SECRET;
	if (!secret) throw new Error("SESSION_SECRET environment variable is required");
	return secret;
}

export function useAppSession() {
	return useSession<SessionData>({
		password: requireSessionSecret(),
		name: "chirp-session",
		cookie: {
			httpOnly: true,
			secure: process.env.NODE_ENV === "production",
			sameSite: "lax",
			maxAge: 60 * 60 * 24 * 7, // 7 days
		},
	});
}

export async function getSessionData(): Promise<SessionData | null> {
	const session = await useAppSession();
	if (!session.data.userId) {
		return null;
	}
	return session.data as SessionData;
}

export async function setSessionData(data: SessionData): Promise<void> {
	const session = await useAppSession();
	await session.update(data);
}

export async function clearSessionData(): Promise<void> {
	const session = await useAppSession();
	await session.clear();
}

export async function requireAuth(): Promise<SessionData> {
	const session = await getSessionData();
	if (!session) {
		throw new Error("Unauthorized");
	}
	return session;
}
