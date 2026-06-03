import {
	AdminService,
	AuthService,
	BookmarksService,
	CommentsService,
	FeedService,
	FollowsService,
	LikesService,
	NotificationsService,
	PostsService,
	SearchService,
	UsersService,
} from "@chirp/proto";
import { Server, ServerCredentials } from "@grpc/grpc-js";
import { adaptService } from "@protobuf-ts/grpc-backend";
import { ChirpError, ErrorCode } from "../lib/errors";
import { logger } from "../lib/logger";
import { runWithTrace, getTrace } from "../lib/trace";
import { adminHandler } from "./handlers/admin.handler";
import { authHandler } from "./handlers/auth.handler";
import { bookmarksHandler } from "./handlers/bookmarks.handler";
import { commentsHandler } from "./handlers/comments.handler";
import { feedHandler } from "./handlers/feed.handler";
import { followsHandler } from "./handlers/follows.handler";
import { likesHandler } from "./handlers/likes.handler";
import { notificationsHandler } from "./handlers/notifications.handler";
import { postsHandler } from "./handlers/posts.handler";
import { searchHandler } from "./handlers/search.handler";
import { usersHandler } from "./handlers/users.handler";

/**
 * Wraps every method on a handler object with:
 *   1. A unique traceId (via AsyncLocalStorage — propagates through all awaits)
 *   2. Structured start/end logs with duration
 *   3. Unified error classification: known domain errors → correct gRPC status code,
 *      unexpected errors → INTERNAL with the real cause logged server-side only
 *
 * Handlers that already return {success:false, error:"..."} are unaffected —
 * they swallow their own errors and the wrapper never sees a throw.
 * Handlers that throw unhandled (the 6 uncaught admin methods) are now covered.
 */
function createTracedHandler<T extends Record<string, (req: unknown) => Promise<unknown>>>(
	service: string,
	handler: T,
): T {
	const wrapped: Record<string, (req: unknown) => Promise<unknown>> = {};

	for (const [method, fn] of Object.entries(handler)) {
		wrapped[method] = (request) =>
			runWithTrace(service, method, async () => {
				const ctx = getTrace()!;
				logger.info("rpc_start");

				try {
					const result = await fn(request);
					logger.info("rpc_end", { durationMs: Date.now() - ctx.startTime });
					return result;
				} catch (error) {
					const classified = ChirpError.classify(error);
					logger.error("rpc_error", {
						durationMs: Date.now() - ctx.startTime,
						errorCode: classified.errorCode,
						// INTERNAL errors: log the real cause, surface only a generic message
						cause:
							classified.errorCode === ErrorCode.INTERNAL
								? String(
										classified.cause instanceof Error
											? classified.cause.message
											: classified.cause,
									)
								: undefined,
						// Non-INTERNAL: the message is already safe for the client
						message:
							classified.errorCode !== ErrorCode.INTERNAL ? classified.message : undefined,
					});
					throw classified;
				}
			});
	}

	return wrapped as T;
}

export function startGrpcServer(port: number): Promise<Server> {
	const server = new Server();

	// Every handler is traced — unique traceId per RPC, structured logs, error taxonomy
	server.addService(...adaptService(AuthService, createTracedHandler("Auth", authHandler)));
	server.addService(...adaptService(PostsService, createTracedHandler("Posts", postsHandler)));
	server.addService(...adaptService(CommentsService, createTracedHandler("Comments", commentsHandler)));
	server.addService(...adaptService(LikesService, createTracedHandler("Likes", likesHandler)));
	server.addService(...adaptService(FollowsService, createTracedHandler("Follows", followsHandler)));
	server.addService(...adaptService(FeedService, createTracedHandler("Feed", feedHandler)));
	server.addService(...adaptService(SearchService, createTracedHandler("Search", searchHandler)));
	server.addService(...adaptService(UsersService, createTracedHandler("Users", usersHandler)));
	server.addService(...adaptService(AdminService, createTracedHandler("Admin", adminHandler)));
	server.addService(...adaptService(NotificationsService, createTracedHandler("Notifications", notificationsHandler)));
	server.addService(...adaptService(BookmarksService, createTracedHandler("Bookmarks", bookmarksHandler)));

	return new Promise((resolve, reject) => {
		server.bindAsync(`0.0.0.0:${port}`, ServerCredentials.createInsecure(), (error, boundPort) => {
			if (error) {
				logger.error("grpc_bind_failed", { port, error: String(error) });
				reject(error);
				return;
			}
			logger.info("grpc_started", { port: boundPort });
			resolve(server);
		});
	});
}
