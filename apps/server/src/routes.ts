import { Context, Hono } from "hono";
import type { Store } from "./store.js";
import { issueToken, verifyToken } from "./auth/auth.js";

function getUserId(current: Context) {
  const header = current.req.header("Authorization");
  if (!header?.startsWith("Bearer ")) return null;
  return verifyToken(header.slice("Bearer ".length));
}

export function createApi(store: Store) {
  const api = new Hono();

  api.post("/identity", (current) => current.json({ token: issueToken() }));

  api.get("/polls/:id", async (current) => {
    const userId = getUserId(current);

    const poll = await store.getPoll({
      pollId: current.req.param("id"),
      userId,
    });
    if (!poll) return current.json({ error: "poll_not_found" }, 404);

    return current.json(poll);
  });

  api.post("/polls/:id/vote", async (current) => {
    const userId = getUserId(current);
    if (!userId) return current.json({ error: "unauthorized" }, 401);

    const body = await current.req.json().catch(() => null);

    const { optionId } = (body ?? {}) as {
      optionId?: unknown;
    };

    if (typeof optionId !== "string") {
      return current.json({ error: "bad_request" }, 400);
    }
    const result = await store.vote({
      pollId: current.req.param("id"),
      optionId,
      userId,
    });

    if (result === "poll_not_found" || result === "option_not_found") {
      return current.json({ error: result }, 404);
    }
    return current.json(result);
  });

  api.delete("/polls/:id/vote", async (current) => {
    const userId = getUserId(current);
    const optionId = current.req.query("optionId");
    if (!userId) return current.json({ error: "unauthorized" }, 401);

    if (!optionId) return current.json({ error: "bad_request" }, 400);

    const result = await store.unvote({
      pollId: current.req.param("id"),
      optionId,
      userId,
    });

    if (result === "poll_not_found" || result === "option_not_found") {
      return current.json({ error: result }, 404);
    }
    return current.json(result);
  });

  return api;
}
