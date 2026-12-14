import type { Context } from "hono";
import { Hono } from "hono";

import { issueToken, verifyToken } from "./auth/auth.js";
import type { Store, VoteResult } from "./store.js";

function getUserId(current: Context) {
  const header = current.req.header("Authorization");
  if (!header?.startsWith("Bearer ")) return null;
  return verifyToken(header.slice("Bearer ".length));
}

function respondWithVote({
  current,
  result,
}: {
  current: Context;
  result: VoteResult;
}) {
  if (result === "poll_not_found" || result === "option_not_found") {
    return current.json({ error: result }, 404);
  }
  return current.json(result);
}

export function createApi(store: Store) {
  const api = new Hono();

  api.post("/identity", (current) => current.json({ token: issueToken() }));

  api.get("/polls/:id", async (current) => {
    const poll = await store.getPoll({
      pollId: current.req.param("id"),
      userId: getUserId(current),
    });
    if (!poll) return current.json({ error: "poll_not_found" }, 404);

    return current.json(poll);
  });

  api.post("/polls/:id/vote", async (current) => {
    const userId = getUserId(current);
    if (!userId) return current.json({ error: "unauthorized" }, 401);

    const body = (await current.req.json().catch(() => null)) as {
      optionId?: unknown;
    } | null;
    const optionId = body?.optionId;
    if (typeof optionId !== "string") {
      return current.json({ error: "bad_request" }, 400);
    }

    const result = await store.vote({
      pollId: current.req.param("id"),
      optionId,
      userId,
    });
    return respondWithVote({ current, result });
  });

  api.delete("/polls/:id/vote", async (current) => {
    const userId = getUserId(current);
    if (!userId) return current.json({ error: "unauthorized" }, 401);

    const optionId = current.req.query("optionId");
    if (!optionId) return current.json({ error: "bad_request" }, 400);

    const result = await store.unvote({
      pollId: current.req.param("id"),
      optionId,
      userId,
    });
    return respondWithVote({ current, result });
  });

  return api;
}
