import { describe, expect, it } from "vitest";

import { issueToken, verifyToken } from "../auth";

describe("tokens", () => {
  it("verifies a token it issued", () => {
    const token = issueToken();
    const userId = verifyToken(token);

    expect(userId).toBe(token.split(".")[0]);
  });

  it("rejects a token with a tampered userId", () => {
    const [, signature] = issueToken().split(".");

    expect(verifyToken(`someone-else-1234.${signature}`)).toBeNull();
  });

  it("rejects garbage and empty input", () => {
    expect(verifyToken(undefined)).toBeNull();
    expect(verifyToken("")).toBeNull();
    expect(verifyToken("not-a-token")).toBeNull();
    expect(verifyToken("a.b.c")).toBeNull();
  });
});
