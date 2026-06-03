import { getTrace } from "./trace";

type LogLevel = "info" | "warn" | "error";

/**
 * Emit a single structured JSON log line to stdout (info/warn) or stderr (error).
 * The trace context (traceId, service, method) is injected automatically from
 * AsyncLocalStorage — callers don't need to pass it.
 *
 * Using process.stdout.write instead of console.log avoids the extra formatting
 * and ensures one JSON object per line, which log aggregators (Datadog, etc.) expect.
 */
function log(level: LogLevel, message: string, data?: Record<string, unknown>): void {
	const ctx = getTrace();
	const entry: Record<string, unknown> = {
		timestamp: new Date().toISOString(),
		level,
		message,
	};

	// Attach trace fields only when inside a traced request — startup logs won't have them
	if (ctx) {
		entry.traceId = ctx.traceId;
		entry.service = ctx.service;
		entry.method = ctx.method;
	}

	if (data) Object.assign(entry, data);

	const line = JSON.stringify(entry) + "\n";
	if (level === "error") {
		process.stderr.write(line);
	} else {
		process.stdout.write(line);
	}
}

export const logger = {
	info: (message: string, data?: Record<string, unknown>) => log("info", message, data),
	warn: (message: string, data?: Record<string, unknown>) => log("warn", message, data),
	error: (message: string, data?: Record<string, unknown>) => log("error", message, data),
};
