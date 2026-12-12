import { Hono } from "hono";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { pool, redis } from "../db/clients";
import { PgStore } from "../db/pg-store";
import { createApi } from "../routes";

const POLL = "/api/polls/frameworks";
const ALICE = "user-alice-1";
const ALEX = "user-alex-0002";


let app:Hono

beforeEach(async () => {
  await pool.query("TRUNCATE votes");
  await redis.flushdb();
  app = new Hono().route("/api", createApi(new PgStore()));
});

afterAll(async () => {
  await pool.end();
  redis.disconnect();
});

const get = (userId: string) => app.request(`${POLL}?userId=${userId}`);

const vote = (userId: string, optionId: string) =>
  app.request(`${POLL}/vote`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ optionId, userId }),
  });

const unvote = (userId: string, optionId: string) =>
  app.request(`${POLL}/vote?optionId=${optionId}&userId=${userId}`, {
    method: "DELETE",
  });

const countOf = (poll: any, optionId: string) =>
  poll.options.find((o: any) => o.id === optionId).count;

describe("GET /polls/:id", () => {
  it("returns zero counts for a fresh poll", async () => {
    const res = await get(ALICE);
    const poll = await res.json();

    expect(res.status).toBe(200);
    expect(poll.totalVotes).toBe(0);
    expect(poll.options.every((o: any) => o.count === 0)).toBe(true);
  });

  it("returns 404 for an unknown poll", async () => {
    const res = await app.request(`/api/polls/nope?userId=${ALICE}`);
    expect(res.status).toBe(404);
  });
});

describe("voting", () => {
  it("counts a vote and marks it for the voter only", async () => {
    await vote(ALICE, "react");

    const alice = await (await get(ALICE)).json();
    const alex = await (await get(ALEX)).json();

    expect(countOf(alice, "react")).toBe(1);
    expect(alice.options.find((o: any) => o.id === "react").userVotedForOption).toBe(true);
    expect(alex.options.find((o: any) => o.id === "react").userVotedForOption).toBe(false);
  });

  it("is idempotent: the same vote twice counts once", async () => {
    await vote(ALICE, "react");
    const res = await vote(ALICE, "react");
    const poll = await res.json();

    expect(countOf(poll, "react")).toBe(1);
  });

  it("totalVotes counts respondents, not votes", async () => {
    await vote(ALICE, "react");
    await vote(ALICE, "vue");
    const res = await vote(ALEX, "react");
    const poll = await res.json();

    expect(poll.totalVotes).toBe(2);
  });

  it("unvote removes the vote and updates totalVotes", async () => {
    await vote(ALICE, "react");
    const res = await unvote(ALICE, "react");
    const poll = await res.json();

    expect(countOf(poll, "react")).toBe(0);
    expect(poll.totalVotes).toBe(0);
  });
});

describe("validation", () => {
  it("rejects a malformed userId with 400", async () => {
    const res = await get("x"); 
    expect(res.status).toBe(400);
  });

  it("returns 404 when voting for an unknown option", async () => {
    const res = await vote(ALICE, "angular");
    expect(res.status).toBe(404);
  });

  it("returns 404 when voting in an unknown poll", async () => {
    const res = await app.request("/api/polls/nope/vote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ optionId: "react", userId: ALICE }),
    });
    expect(res.status).toBe(404);
  });

  it("rejects a vote without optionId with 400", async () => {
    const res = await app.request(`${POLL}/vote`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId: ALICE }),
    });
    expect(res.status).toBe(400);
  });
});

describe("cache", () => {
  it("keeps fresh counts in Redis after a write", async () => {
    await get(ALICE);
    await vote(ALICE, "react"); 

    const cached = JSON.parse((await redis.get("poll:frameworks:counts"))!);
    expect(countOf(cached, "react")).toBe(1);
  });
});