import { defineConfig } from "vitest/config";

export default defineConfig({
	test: {
		globals: true,
		environment: "node",
		// Set required secrets before any module loads — tests must not rely on
		// hardcoded fallbacks, which is exactly the vulnerability being fixed.
		env: {
			GRPC_JWT_SECRET: "test-jwt-secret-minimum-32-characters-here",
			SESSION_SECRET: "test-session-secret-minimum-32-chars",
		},
		include: ["src/**/*.test.ts", "tests/**/*.test.ts"],
		setupFiles: ["./tests/setup.ts"],
		coverage: {
			provider: "v8",
			reporter: ["text", "json", "html"],
			include: ["src/services/**/*.ts"],
			exclude: ["src/**/*.test.ts"],
		},
	},
});
