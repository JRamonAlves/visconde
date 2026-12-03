import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/main/**", "src/shared/**"],
      // index.ts only wires Electron to the core; the e2e suite covers it.
      exclude: ["src/**/*.test.ts", "src/main/index.ts"],
      reporter: ["text", "json-summary", "json"],
      reportOnFailure: true,
    },
  },
});
