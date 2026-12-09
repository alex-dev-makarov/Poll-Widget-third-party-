import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { MemoryStore } from "./memory-store";
import { createApi } from "./routes";

const store = new MemoryStore();

const app = new Hono();

app.route('/api', createApi(store))


serve({ fetch: app.fetch, port: 6000 }, () => console.log('http://localhost:6000'));