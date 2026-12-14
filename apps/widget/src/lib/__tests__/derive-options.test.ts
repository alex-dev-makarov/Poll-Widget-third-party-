import { describe, expect, it } from "vitest";

import type { TPollOption, TPollView } from "../../api";
import { deriveOptions } from "../derive-options";

const makePoll = (
  options: TPollOption[],
  totalVotes: number,
): TPollView => ({
  id: "p",
  question: "Q?",
  lastUpdated: 0,
  totalVotes,
  options,
});

const option = (
  id: string,
  count: number,
  userVotedForOption = false,
): TPollOption => ({ id, label: id.toUpperCase(), count, userVotedForOption });

describe("deriveOptions", () => {
  it("returns zero percent for every option when there are no votes", () => {
    const poll = makePoll([option("a", 0), option("b", 0)], 0);

    expect(deriveOptions(poll, [])).toEqual({
      totalVotes: 0,
      options: [
        { id: "a", label: "A", count: 0, percent: 0, isSelected: false },
        { id: "b", label: "B", count: 0, percent: 0, isSelected: false },
      ],
    });
  });

  it("sorts by count descending", () => {
    const poll = makePoll([option("a", 1), option("b", 3)], 4);
    const { options } = deriveOptions(poll, []);

    expect(options.map((o) => o.id)).toEqual(["b", "a"]);
    expect(options.map((o) => o.percent)).toEqual([75, 25]);
  });

  it("keeps poll order for ties", () => {
    const poll = makePoll(
      [option("a", 2), option("b", 5), option("c", 2), option("d", 2)],
      11,
    );

    expect(deriveOptions(poll, []).options.map((o) => o.id)).toEqual([
      "b",
      "a",
      "c",
      "d",
    ]);
  });

  it("applies an optimistic vote for a first-time voter", () => {
    const poll = makePoll([option("a", 1), option("b", 1)], 2);
    const { options, totalVotes } = deriveOptions(poll, ["b"]);

    expect(totalVotes).toBe(3);
    expect(options[0]).toEqual({
      id: "b",
      label: "B",
      count: 2,
      percent: 67,
      isSelected: true,
    });
    expect(options[1]).toMatchObject({ id: "a", count: 1, percent: 33 });
  });

  it("moves a confirmed vote without changing the voter total", () => {
    const poll = makePoll([option("a", 2, true), option("b", 1)], 3);
    const { options, totalVotes } = deriveOptions(poll, ["b"]);

    expect(totalVotes).toBe(3);
    expect(options.map((o) => [o.id, o.count, o.isSelected])).toEqual([
      ["b", 2, true],
      ["a", 1, false],
    ]);
  });

  it("removes the voter when all selections are cleared", () => {
    const poll = makePoll([option("a", 1, true)], 1);

    expect(deriveOptions(poll, [])).toEqual({
      totalVotes: 0,
      options: [
        { id: "a", label: "A", count: 0, percent: 0, isSelected: false },
      ],
    });
  });

  it("caps percent at 100 when a count exceeds the voter total", () => {
    const poll = makePoll([option("a", 3, true), option("b", 1, true)], 1);
    const { options } = deriveOptions(poll, ["a", "b"]);

    expect(options.map((o) => o.percent)).toEqual([100, 100]);
  });
});
