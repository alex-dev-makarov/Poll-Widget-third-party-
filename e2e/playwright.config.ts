import { defineConfig } from "@playwright/test";

const isCI = !!process.env.CI;

const serverEnv = {
  DATABASE_URL:
    process.env.DATABASE_URL ?? "postgres://poll:poll@localhost:5432/poll_test",
  REDIS_URL: process.env.REDIS_URL ?? "redis://localhost:6379/1",
};

export default defineConfig({
  testDir: "./__tests__",
  workers: 1,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: "http://localhost:2000",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
  webServer: [
    {
      command: "pnpm --filter @poll/server exec tsx src/index.ts",
      url: "http://127.0.0.1:3001/health",
      env: serverEnv,
      reuseExistingServer: !isCI,
    },
    {
      command: "pnpm --filter @poll/demo-host exec tsx server.ts",
      url: "http://localhost:2000",
      reuseExistingServer: !isCI,
    },
  ],
});
