import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e",
  updateSnapshots: "none",
  timeout: 60000,
  workers: 2,
  fullyParallel: false,
  snapshotPathTemplate: "{testDir}/visual/{projectName}/{arg}{ext}",
  use: {
    baseURL: "http://127.0.0.1:4178/",
    viewport: { width: 960, height: 800 },
    deviceScaleFactor: 1,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "firefox", use: { browserName: "firefox" } },
  ],
  reporter: [["list"], ["html", { open: "never" }]],
  webServer: {
    command: "node tests/server.mjs",
    url: "http://127.0.0.1:4178/",
    reuseExistingServer: !process.env.CI,
  },
});
