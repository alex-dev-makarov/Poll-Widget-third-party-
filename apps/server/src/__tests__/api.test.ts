import { Hono } from "hono";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { pool, redis } from "../db/clients";
import { PgStore } from "../db/pg-store";
import { createApp } from "../app";

let app: Hono;
let alice: string;
let alex: string;

const POLL = "/api/polls/frameworks";

const auth = (token?: string): Record<string, string> =>
  token ? { Authorization: `Bearer ${token}` } : {};

const identify = async () => {
  const res = await app.request("/api/identity", { method: "POST" });
  return (await res.json()).token;
};

beforeEach(async () => {
  await pool.query("TRUNCATE votes");
  await redis.flushdb();
  app = createApp(new PgStore());
  alice = await identify();
  alex = await identify();
});

afterAll(async () => {
  await pool.end();
  redis.disconnect();
});

const get = (token?: string) => app.request(POLL, { headers: auth(token) });

const vote = ({ token, optionId }: { token?: string; optionId: string }) =>
  app.request(`${POLL}/vote`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...auth(token) },
    body: JSON.stringify({ optionId }),
  });

const unvote = ({ token, optionId }: { token: string; optionId: string }) =>
  app.request(`${POLL}/vote?optionId=${optionId}`, {
    method: "DELETE",
    headers: auth(token),
  });

const countOf = ({ poll, optionId }: { poll: any; optionId: string }) =>
  poll.options.find((o: any) => o.id === optionId).count;

describe("GET /polls/:id", () => {
  it("returns zero counts for a fresh poll", async () => {
    const res = await get(alice);
    const poll = await res.json();

    expect(res.status).toBe(200);
    expect(poll.totalVotes).toBe(0);
    expect(poll.options.every((o: any) => o.count === 0)).toBe(true);
  });

  it("returns 404 for an unknown poll", async () => {
    const res = await app.request(`/api/polls/nope`, { headers: auth(alice) });
    expect(res.status).toBe(404);
  });
});

describe("option ordering", () => {
  const ids = (poll: any) => poll.options.map((o: any) => o.id);

  it("orders options by votes desc, ties by original position", async () => {
    expect(ids(await (await get(alice)).json())).toEqual([
      "react", "vue", "svelte", "vanilla",
    ]);

    await vote({ token: alice, optionId: "svelte" });
    await vote({ token: alex, optionId: "svelte" });
    await vote({ token: alice, optionId: "vanilla" });

    expect(ids(await (await get(alice)).json())).toEqual([
      "svelte", "vanilla", "react", "vue",
    ]);
  });
});

describe("voting", () => {
  it("counts a vote and marks it for the voter only", async () => {
    await vote({ token: alice, optionId: "react" });

    const aliceUser = await (await get(alice)).json();
    const alexUser = await (await get(alex)).json();

    expect(countOf({ poll: aliceUser, optionId: "react" })).toBe(1);
    expect(
      aliceUser.options.find((o: any) => o.id === "react").userVotedForOption,
    ).toBe(true);
    expect(
      alexUser.options.find((o: any) => o.id === "react").userVotedForOption,
    ).toBe(false);
  });

  it("is idempotent: the same vote twice counts once", async () => {
    await vote({ token: alice, optionId: "react" });
    const res = await vote({ token: alice, optionId: "react" });
    const poll = await res.json();

    expect(countOf({ poll, optionId: "react" })).toBe(1);
  });

  it("totalVotes counts respondents, not votes", async () => {
    await vote({ token: alice, optionId: "react" });
    await vote({ token: alice, optionId: "vue" });
    const res = await vote({ token: alex, optionId: "react" });
    const poll = await res.json();

    expect(poll.totalVotes).toBe(2);
  });

  it("unvote removes the vote and updates totalVotes", async () => {
    await vote({ token: alice, optionId: "react" });
    const res = await unvote({ token: alice, optionId: "react" });
    const poll = await res.json();

    expect(countOf({ poll, optionId: "react" })).toBe(0);
    expect(poll.totalVotes).toBe(0);
  });
});

describe("auth", () => {
  it("issues a signed token", async () => {
    expect(alice.split(".")).toHaveLength(2);
    expect(alice).not.toBe(alex);
  });

  it("returns 401 when voting without a token", async () => {
    expect((await vote({ optionId: "react" })).status).toBe(401);
  });

  it("returns 401 for a forged token", async () => {
    const forged = `${alice.split(".")[0]}.AAAA`;
    expect((await vote({ token: forged, optionId: "react" })).status).toBe(401);
  });

  it("treats GET without a token as an anonymous viewer", async () => {
    await vote({ token: alice, optionId: "react" });
    const poll = await (await get()).json();

    expect(countOf({ poll, optionId: "react" })).toBe(1);
    expect(poll.options.every((o: any) => !o.userVotedForOption)).toBe(true);
  });
});

describe("validation", () => {
  it("returns 404 when voting for an unknown option", async () => {
    expect((await vote({ token: alice, optionId: "angular" })).status).toBe(404);
  });

  it("returns 404 when voting in an unknown poll", async () => {
    const res = await app.request("/api/polls/nope/vote", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...auth(alice) },
      body: JSON.stringify({ optionId: "react" }),
    });
    expect(res.status).toBe(404);
  });

  it("rejects a vote without optionId with 400", async () => {
    const res = await app.request(`${POLL}/vote`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...auth(alice) },
      body: JSON.stringify({}),
    });
    expect(res.status).toBe(400);
  });
});

describe("cache", () => {
  it("keeps fresh counts in Redis after a write", async () => {
    await get(alice);
    await vote({ token: alice, optionId: "react" });

    const cached = JSON.parse((await redis.get("poll:frameworks:counts"))!);
    expect(countOf({ poll: cached, optionId: "react" })).toBe(1);
  });
});

describe("app", () => {
  it("answers the health check", async () => {
    const res = await app.request("/health");
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ status: "ok" });
  });

  it("returns a JSON 404 for unknown routes", async () => {
    const res = await app.request("/nope");
    expect(res.status).toBe(404);
    expect(await res.json()).toEqual({ error: "not_found" });
  });

  it("sends CORS headers on API routes", async () => {
    const res = await app.request(POLL, { headers: { Origin: "http://a.test" } });
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
  });

  it("returns 401 when unvoting without a token", async () => {
    const res = await app.request(`${POLL}/vote?optionId=react`, { method: "DELETE" });
    expect(res.status).toBe(401);
  });

  it("returns 400 when unvoting without optionId", async () => {
    const res = await app.request(`${POLL}/vote`, {
      method: "DELETE",
      headers: auth(alice),
    });
    expect(res.status).toBe(400);
  });
});
