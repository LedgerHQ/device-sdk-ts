import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["e2e/cases/**/*.spec.ts"],
    // One emulator: the cases run one at a time.
    fileParallelism: false,
    retry: 2,
    testTimeout: 600_000,
    hookTimeout: 600_000,
  },
});
