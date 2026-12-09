import { Hono } from "hono";
import type { Store } from "./store.js";

const USER_ID = /^[A-Za-z0-9-]{8,64}$/;

export function createApi(store: Store) {
  const api = new Hono();

  api.get("/polls/:id", async (current) => {
    const userId = current.req.query("userId") ?? null;
    if (userId && !USER_ID.test(userId))
      return current.json({ error: "bad_user_id" }, 400);

    const poll = await store.getPoll(current.req.param("id"), userId);
    if (!poll) return current.json({ error: "poll_not_found" }, 404);

    return current.json(poll);
  });

  api.post("/polls/:id/vote", async (current) => {
    const body = await current.req.json().catch(() => null);

    const { optionId, userId } = (body ?? {}) as {
      optionId?: unknown;
      userId?: unknown;
    };
    if (
      typeof optionId !== "string" ||
      typeof userId !== "string" ||
      !USER_ID.test(userId)
    ) {
      return current.json({ error: "bad_request" }, 400);
    }
    const result = await store.vote(current.req.param("id"), optionId, userId);

    if (result === "poll_not_found" || result === "option_not_found") {
      return current.json({ error: result }, 404);
    }
    return current.json(result);
  });

  api.delete("/polls/:id/vote", async (current) => {
    const optionId = current.req.query("optionId");
    const userId = current.req.query("userId");

    if (!optionId || !userId || !USER_ID.test(userId))
      return current.json({ error: "bad_request" }, 400);

    const result = await store.unvote(
      current.req.param("id"),
      optionId,
      userId,
    );

    if (result === "poll_not_found" || result === "option_not_found") {
      return current.json({ error: result }, 404);
    }
    return current.json(result);
  });

  return api;
}
