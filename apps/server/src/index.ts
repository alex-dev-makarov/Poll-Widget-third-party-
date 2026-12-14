import { serve } from "@hono/node-server";

import { createApp } from "./app.js";
import { config } from "./config.js";
import { closeClients } from "./db/clients.js";
import { PgStore } from "./db/pg-store.js";

const server = serve(
  { fetch: createApp(new PgStore()).fetch, port: config.port },
  ({ port }) => console.log(`http://localhost:${port}`),
);

function shutdown() {
  server.close(() => {
    closeClients().finally(() => process.exit(0));
  });
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
