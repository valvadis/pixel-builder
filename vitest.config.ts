import { defineConfig } from "vitest/config";
export default defineConfig({
  test: {
    include: ["tests/{unit,integration,architecture}/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/domain/**/*.ts", "src/application/**/*.ts"],
      reporter: ["text", "html", "json-summary"],
      thresholds: { lines: 90, statements: 90, functions: 90, branches: 85 },
    },
  },
});
