import { beforeEach, describe, expect, it, vi } from "vitest";

import { createApi } from "../client";
import type { TAuth } from "../types";

const view = { id: "p", question: "q", lastUpdated: 1, totalVotes: 0, options: [] };
const fetchMock = vi.fn();
const auth: TAuth = { getToken: vi.fn(async () => "tok"), reset: vi.fn() };
const api = createApi({ serverUrl: "http://api.test/api/polls/p", auth });

beforeEach(() => {
  fetchMock.mockReset();
  vi.mocked(auth.reset).mockClear();
  fetchMock.mockImplementation(async () => Response.json(view));
  vi.stubGlobal("fetch", fetchMock);
});

describe("createApi", () => {
  it("GETs the poll with a bearer token", async () => {
    expect(await api.getPoll()).toEqual(view);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://api.test/api/polls/p");
    expect(init.method).toBe("GET");
    expect(init.headers.Authorization).toBe("Bearer tok");
    expect(init.body).toBeUndefined();
  });

  it("POSTs a vote as JSON", async () => {
    await api.vote("react");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://api.test/api/polls/p/vote");
    expect(init.method).toBe("POST");
    expect(init.headers["Content-Type"]).toBe("application/json");
    expect(init.body).toBe(JSON.stringify({ optionId: "react" }));
  });

  it("DELETEs a vote with an encoded optionId", async () => {
    await api.unvote("a b");
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("http://api.test/api/polls/p/vote?optionId=a%20b");
    expect(init.method).toBe("DELETE");
  });

  it("resets auth and retries once on 401", async () => {
    fetchMock.mockImplementationOnce(async () => new Response(null, { status: 401 }));
    expect(await api.getPoll()).toEqual(view);
    expect(auth.reset).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("throws when the retry is also 401", async () => {
    fetchMock.mockImplementation(async () => new Response(null, { status: 401 }));
    await expect(api.getPoll()).rejects.toThrow("HTTP 401");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("throws on non-ok responses without retrying", async () => {
    fetchMock.mockImplementation(async () => new Response(null, { status: 500 }));
    await expect(api.getPoll()).rejects.toThrow("HTTP 500");
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
