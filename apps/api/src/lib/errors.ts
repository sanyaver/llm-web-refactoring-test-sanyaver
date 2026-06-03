import { status as grpcStatus } from "@grpc/grpc-js";

/**
 * All domain error categories, mapped to gRPC status codes.
 * Adding a new category here automatically gives it a transport-level code —
 * clients can switch on the code rather than string-matching error messages.
 */
export enum ErrorCode {
	UNAUTHENTICATED = "UNAUTHENTICATED", // 16 — missing or invalid JWT
	PERMISSION_DENIED = "PERMISSION_DENIED", // 7  — authenticated but wrong role/ownership
	NOT_FOUND = "NOT_FOUND", // 5  — resource does not exist
	ALREADY_EXISTS = "ALREADY_EXISTS", // 6  — duplicate unique field
	INVALID_ARGUMENT = "INVALID_ARGUMENT", // 3  — bad input (validation failure)
	INTERNAL = "INTERNAL", // 13 — unexpected server error
}

const GRPC_CODE: Record<ErrorCode, number> = {
	[ErrorCode.UNAUTHENTICATED]: grpcStatus.UNAUTHENTICATED,
	[ErrorCode.PERMISSION_DENIED]: grpcStatus.PERMISSION_DENIED,
	[ErrorCode.NOT_FOUND]: grpcStatus.NOT_FOUND,
	[ErrorCode.ALREADY_EXISTS]: grpcStatus.ALREADY_EXISTS,
	[ErrorCode.INVALID_ARGUMENT]: grpcStatus.INVALID_ARGUMENT,
	[ErrorCode.INTERNAL]: grpcStatus.INTERNAL,
};

export class ChirpError extends Error {
	readonly errorCode: ErrorCode;
	/**
	 * grpc-js reads `.code` on thrown errors to determine the gRPC status.
	 * Setting it here means every ChirpError is automatically translated to
	 * the right status code at the transport layer — no per-handler mapping needed.
	 */
	readonly code: number;

	constructor(
		errorCode: ErrorCode,
		message: string,
		readonly cause?: unknown,
	) {
		super(message);
		this.name = "ChirpError";
		this.errorCode = errorCode;
		this.code = GRPC_CODE[errorCode];
	}

	/**
	 * Classify any thrown value into a ChirpError.
	 * Pattern-matches the error message against known domain errors so handlers
	 * don't need to know about error codes — they just throw plain Errors as before.
	 *
	 * INTERNAL errors surface only a generic message to the client; the real
	 * cause is kept on `cause` for logging only.
	 */
	static classify(error: unknown): ChirpError {
		if (error instanceof ChirpError) return error;
		const msg = error instanceof Error ? error.message : String(error);

		if (/not found/i.test(msg))
			return new ChirpError(ErrorCode.NOT_FOUND, msg, error);

		if (/already exists|already taken|already following|already liked/i.test(msg))
			return new ChirpError(ErrorCode.ALREADY_EXISTS, msg, error);

		if (/invalid email or password|authentication required|invalid or expired session/i.test(msg))
			return new ChirpError(ErrorCode.UNAUTHENTICATED, msg, error);

		if (/admin access required|super admin|only edit your own|only delete your own|cannot ban admin|cannot delete admin/i.test(msg))
			return new ChirpError(ErrorCode.PERMISSION_DENIED, msg, error);

		if (/is required|must be|characters|invalid role|edit window|cannot reply|self-follow/i.test(msg))
			return new ChirpError(ErrorCode.INVALID_ARGUMENT, msg, error);

		// INTERNAL: hide the real message from the client, log it server-side
		return new ChirpError(ErrorCode.INTERNAL, "An internal error occurred", error);
	}
}
