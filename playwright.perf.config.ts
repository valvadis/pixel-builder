import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/perf",
  timeout: 600000,
  workers: 1,
  use: {
    browserName: "chromium",
    baseURL: "http://127.0.0.1:4179/",
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
  },
  reporter: [["list"]],
  webServer: {
    command: "node tests/server.mjs",
    env: { PORT: "4179", PERF: "1" },
    url: "http://127.0.0.1:4179/",
    reuseExistingServer: false,
  },
});
