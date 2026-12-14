import { describe, expect, it } from "vitest";

import { isValidPollId, parseMax } from "../poll-id";

describe("isValidPollId", () => {
  it.each(["frameworks", "poll-1", "a_b", "ABC123"])("accepts %s", (id) => {
    expect(isValidPollId(id)).toBe(true);
  });

  it.each(["", "a b", "a/b", "../x", "a?b=1", "<script>", null, undefined])(
    "rejects %j",
    (id) => {
      expect(isValidPollId(id)).toBe(false);
    },
  );
});

describe("parseMax", () => {
  it("parses positive integers", () => {
    expect(parseMax("3")).toBe(3);
  });

  it.each(["0", "-1", "1.5", "abc", "", null, undefined])(
    "returns undefined for %j",
    (value) => {
      expect(parseMax(value)).toBeUndefined();
    },
  );
});
