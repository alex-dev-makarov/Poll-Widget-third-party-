import { beforeEach, describe, expect, it, vi } from "vitest";

import { createAuth } from "../auth";

const identityUrl = "http://api.test/api/identity";
const fetchMock = vi.fn();

beforeEach(() => {
  localStorage.clear();
  fetchMock.mockReset();
  fetchMock.mockImplementation(async () => Response.json({ token: "tok-1" }));
  vi.stubGlobal("fetch", fetchMock);
});

describe("createAuth", () => {
  it("fetches a token via POST and stores it", async () => {
    const auth = createAuth({ identityUrl });
    expect(await auth.getToken()).toBe("tok-1");
    expect(fetchMock).toHaveBeenCalledWith(identityUrl, { method: "POST" });
    expect(localStorage.getItem("poll-widget:token")).toBe("tok-1");
  });

  it("reuses the token from memory", async () => {
    const auth = createAuth({ identityUrl });
    await auth.getToken();
    await auth.getToken();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("uses a stored token without fetching", async () => {
    localStorage.setItem("poll-widget:token", "stored");
    expect(await createAuth({ identityUrl }).getToken()).toBe("stored");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("dedupes concurrent token requests", async () => {
    const auth = createAuth({ identityUrl });
    await Promise.all([auth.getToken(), auth.getToken(), auth.getToken()]);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("fetches a new token after reset", async () => {
    const auth = createAuth({ identityUrl });
    await auth.getToken();
    auth.reset();
    expect(localStorage.getItem("poll-widget:token")).toBeNull();
    fetchMock.mockImplementation(async () => Response.json({ token: "tok-2" }));
    expect(await auth.getToken()).toBe("tok-2");
  });

  it("rejects and allows retry when the identity request fails", async () => {
    fetchMock.mockImplementationOnce(async () => new Response(null, { status: 500 }));
    const auth = createAuth({ identityUrl });
    await expect(auth.getToken()).rejects.toThrow("HTTP 500");
    expect(await auth.getToken()).toBe("tok-1");
  });

  it("works when localStorage throws", async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(await createAuth({ identityUrl }).getToken()).toBe("tok-1");
    vi.restoreAllMocks();
  });

  it("keeps state isolated between instances", async () => {
    const a = createAuth({ identityUrl });
    await a.getToken();
    localStorage.clear();
    await createAuth({ identityUrl }).getToken();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
