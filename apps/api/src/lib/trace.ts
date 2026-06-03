import { AsyncLocalStorage } from "node:async_hooks";
import { randomUUID } from "node:crypto";

export interface TraceContext {
	readonly traceId: string;
	readonly service: string;
	readonly method: string;
	readonly startTime: number;
}

/**
 * One store per Node.js process. AsyncLocalStorage propagates the context
 * automatically through async/await chains — no need to pass traceId manually
 * through every function call in the service layer.
 */
const store = new AsyncLocalStorage<TraceContext>();

/**
 * Run `fn` inside a new trace context. Every log call within `fn` (or any
 * async code it awaits) will automatically include the traceId.
 */
export function runWithTrace<T>(service: string, method: string, fn: () => T): T {
	const ctx: TraceContext = {
		traceId: randomUUID(),
		service,
		method,
		startTime: Date.now(),
	};
	return store.run(ctx, fn);
}

export function getTrace(): TraceContext | undefined {
	return store.getStore();
}
