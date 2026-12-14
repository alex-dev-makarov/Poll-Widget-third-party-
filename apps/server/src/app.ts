import path from "node:path";
import { fileURLToPath } from "node:url";

import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { cors } from "hono/cors";

import { config } from "./config.js";
import { createApi } from "./routes.js";
import type { Store } from "./store.js";

const widgetDist = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "../../widget/dist",
);

export function createApp(store: Store) {
  const app = new Hono();

  app.get("/health", (current) => current.json({ status: "ok" }));

  app.use(
    "/api/*",
    cors({
      origin: config.corsOrigin,
      allowHeaders: ["Content-Type", "Authorization"],
    }),
  );
  app.route("/api", createApi(store));

  app.use("/w/*", async (current, next) => {
    await next();
    current.header("Content-Security-Policy", "frame-ancestors *");
  });
  app.use(
    "/w/*",
    serveStatic({
      root: path.relative(process.cwd(), widgetDist) || ".",
      rewriteRequestPath: (p) => p.replace(/^\/w/, ""),
    }),
  );

  app.notFound((current) => current.json({ error: "not_found" }, 404));
  app.onError((error, current) => {
    console.error(error);
    return current.json({ error: "internal_error" }, 500);
  });

  return app;
}
