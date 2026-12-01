import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    include: ["tests/unit/**/*.test.ts", "tests/rls/**/*.test.ts"],
    setupFiles: ["tests/setup.ts"],
    // the database tests share one local database: one file at a time,
    // so one file's clean-up never lands in the middle of another's counts
    fileParallelism: false,
  },
});
