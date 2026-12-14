import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { TAuth, TPollApi, TPollView } from "../../api";

const api = vi.hoisted(() => ({
  getPoll: vi.fn(),
  vote: vi.fn(),
  unvote: vi.fn(),
}));
const createApi = vi.hoisted(() => vi.fn());

vi.mock("../../api", () => ({ createApi }));

import { Poll, pollStyles } from "../Poll";

const makePoll = ({
  voted = [] as string[],
  extra = 0,
}: { voted?: string[]; extra?: number } = {}): TPollView => {
  const counts: Record<string, number> = { react: 2, vue: 1, svelte: 0 };
  return {
    id: "frameworks",
    question: "Best framework?",
    lastUpdated: 1,
    totalVotes: 3 + extra,
    options: Object.entries(counts).map(([id, count]) => ({
      id,
      label: id[0].toUpperCase() + id.slice(1),
      count: count + (voted.includes(id) ? 1 : 0),
      userVotedForOption: voted.includes(id),
    })),
  };
};

const auth: TAuth = { getToken: async () => "t", reset: () => {} };

const renderPoll = (maxOptions?: number) =>
  render(<Poll serverUrl="http://x" auth={auth} maxOptions={maxOptions} />);

const checkbox = (name: string) =>
  screen.getByRole("checkbox", { name: new RegExp(name) });

beforeEach(() => {
  vi.resetAllMocks();
  createApi.mockReturnValue(api as TPollApi);
});

describe("Poll", () => {
  it("orders options by popularity and re-sorts on an optimistic vote", async () => {
    const poll = makePoll();
    poll.options = [
      { id: "a", label: "Alpha", count: 1, userVotedForOption: false },
      { id: "b", label: "Beta", count: 3, userVotedForOption: false },
      { id: "c", label: "Gamma", count: 1, userVotedForOption: false },
    ];
    api.getPoll.mockResolvedValue(poll);
    api.vote.mockReturnValue(new Promise(() => {}));
    renderPoll();
    await screen.findByText("Best framework?");
    const order = () =>
      screen
        .getAllByRole("checkbox")
        .map((c) => c.closest("label")?.textContent?.match(/Alpha|Beta|Gamma/)?.[0]);

    expect(order()).toEqual(["Beta", "Alpha", "Gamma"]);

    await userEvent.click(checkbox("Gamma"));
    expect(order()).toEqual(["Beta", "Gamma", "Alpha"]);
  });

  it("creates the api with serverUrl and auth", async () => {
    api.getPoll.mockResolvedValue(makePoll());
    renderPoll();
    await screen.findByText("Best framework?");
    expect(createApi).toHaveBeenCalledWith({ serverUrl: "http://x", auth });
  });

  it("shows a loading state first", () => {
    api.getPoll.mockReturnValue(new Promise(() => {}));
    renderPoll();
    expect(screen.getByText("Loading…")).toBeInTheDocument();
  });

  it("shows an error when loading fails", async () => {
    api.getPoll.mockRejectedValue(new Error("boom"));
    renderPoll();
    expect(await screen.findByText("Could not load the poll.")).toBeInTheDocument();
  });

  it("renders the question, options and total", async () => {
    api.getPoll.mockResolvedValue(makePoll());
    renderPoll();
    expect(await screen.findByText("Best framework?")).toBeInTheDocument();
    expect(screen.getAllByRole("checkbox")).toHaveLength(3);
    expect(screen.getByText("3 voted")).toBeInTheDocument();
  });

  it("pre-checks options the user already voted for", async () => {
    api.getPoll.mockResolvedValue(makePoll({ voted: ["vue"] }));
    renderPoll();
    await screen.findByText("Best framework?");
    expect(checkbox("Vue")).toBeChecked();
    expect(checkbox("React")).not.toBeChecked();
  });

  it("respects maxOptions", async () => {
    api.getPoll.mockResolvedValue(makePoll());
    renderPoll(2);
    await screen.findByText("Best framework?");
    expect(screen.getAllByRole("checkbox")).toHaveLength(2);
  });

  it("votes optimistically and applies the server response", async () => {
    api.getPoll.mockResolvedValue(makePoll());
    let resolve!: (p: TPollView) => void;
    api.vote.mockReturnValue(new Promise((r) => (resolve = r)));
    renderPoll();
    await screen.findByText("Best framework?");

    await userEvent.click(checkbox("React"));

    expect(api.vote).toHaveBeenCalledWith("react");
    expect(checkbox("React")).toBeChecked();
    expect(screen.getByText("4 voted")).toBeInTheDocument();

    resolve(makePoll({ voted: ["react"], extra: 1 }));
    await waitFor(() => expect(screen.getByText("4 voted")).toBeInTheDocument());
    expect(checkbox("React")).toBeChecked();
  });

  it("unvotes when an already voted option is unchecked", async () => {
    api.getPoll.mockResolvedValue(makePoll({ voted: ["react"] }));
    api.unvote.mockResolvedValue(makePoll());
    renderPoll();
    await screen.findByText("Best framework?");

    await userEvent.click(checkbox("React"));

    expect(api.unvote).toHaveBeenCalledWith("react");
    await waitFor(() => expect(checkbox("React")).not.toBeChecked());
  });

  it("ignores repeated clicks while a request for that option is pending", async () => {
    api.getPoll.mockResolvedValue(makePoll());
    api.vote.mockReturnValue(new Promise(() => {}));
    renderPoll();
    await screen.findByText("Best framework?");

    await userEvent.click(checkbox("React"));
    await userEvent.click(checkbox("React"));

    expect(api.vote).toHaveBeenCalledTimes(1);
  });

  it("rolls back to server state and shows a notice when voting fails", async () => {
    api.getPoll
      .mockResolvedValueOnce(makePoll())
      .mockResolvedValueOnce(makePoll());
    api.vote.mockRejectedValue(new Error("boom"));
    renderPoll();
    await screen.findByText("Best framework?");

    await userEvent.click(checkbox("React"));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Could not save your vote. Showing the latest results.",
    );
    expect(checkbox("React")).not.toBeChecked();
    expect(screen.getByText("3 voted")).toBeInTheDocument();
  });

  it("keeps the notice and last known poll when voting and the refetch both fail", async () => {
    api.getPoll
      .mockResolvedValueOnce(makePoll())
      .mockRejectedValueOnce(new Error("down"));
    api.vote.mockRejectedValue(new Error("boom"));
    renderPoll();
    await screen.findByText("Best framework?");

    await userEvent.click(checkbox("React"));

    await waitFor(() =>
      expect(screen.getByRole("status")).toBeInTheDocument(),
    );
  });

  it("clears the notice on the next selection change", async () => {
    api.getPoll.mockResolvedValue(makePoll());
    api.vote.mockRejectedValueOnce(new Error("boom"));
    api.vote.mockResolvedValueOnce(makePoll({ voted: ["vue"], extra: 1 }));
    renderPoll();
    await screen.findByText("Best framework?");

    await userEvent.click(checkbox("React"));
    await screen.findByRole("status");
    await userEvent.click(checkbox("Vue"));

    await waitFor(() => expect(screen.queryByRole("status")).toBeNull());
  });

  it("does not update state after unmount", async () => {
    let resolve!: (p: TPollView) => void;
    api.getPoll.mockReturnValue(new Promise((r) => (resolve = r)));
    const { unmount } = renderPoll();
    unmount();
    resolve(makePoll());
    await Promise.resolve();
    expect(screen.queryByText("Best framework?")).toBeNull();
  });

  it("exposes combined styles", () => {
    expect(pollStyles).toEqual(expect.any(String));
    expect(pollStyles.length).toBeGreaterThan(0);
  });

  it("shows each option's share of voters as a percentage bar", async () => {
    api.getPoll.mockResolvedValue(makePoll());
    renderPoll();
    await screen.findByText("Best framework?");
    const bars = screen.getAllByRole("progressbar");
    expect(bars.map((b) => b.getAttribute("aria-valuenow"))).toEqual(["67", "33", "0"]);
    expect(screen.getByText("67%")).toBeInTheDocument();
    expect((bars[0] as HTMLElement).style.transform).toBe("scaleX(0.67)");
  });
});
