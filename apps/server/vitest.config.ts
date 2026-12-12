import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    env: {
      DATABASE_URL: "postgres://poll:poll@localhost:5432/poll_test",
      REDIS_URL: "redis://localhost:6379/1",
    },
    fileParallelism: false,
  },
});