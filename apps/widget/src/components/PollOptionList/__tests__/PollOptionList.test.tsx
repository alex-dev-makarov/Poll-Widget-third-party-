import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PollOptionList, pollOptionListCss } from "../PollOptionList";

const items = ["a", "b", "c", "d"].map((x) => <div key={x}>{x}</div>);

describe("PollOptionList", () => {
  it("renders the question as heading and group label", () => {
    render(<PollOptionList question="Best framework?">{items}</PollOptionList>);
    expect(
      screen.getByRole("heading", { name: "Best framework?" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("group", { name: "Best framework?" }),
    ).toBeInTheDocument();
  });

  it("renders all children when maxOptions is not set", () => {
    render(<PollOptionList question="q">{items}</PollOptionList>);
    expect(within(screen.getByRole("group")).getAllByText(/^[a-d]$/)).toHaveLength(4);
  });

  it("limits children to maxOptions", () => {
    render(
      <PollOptionList question="q" maxOptions={2}>
        {items}
      </PollOptionList>,
    );
    expect(screen.getByText("a")).toBeInTheDocument();
    expect(screen.getByText("b")).toBeInTheDocument();
    expect(screen.queryByText("c")).toBeNull();
  });

  it("renders nothing when maxOptions is 0", () => {
    render(
      <PollOptionList question="q" maxOptions={0}>
        {items}
      </PollOptionList>,
    );
    expect(screen.getByRole("group")).toBeEmptyDOMElement();
  });

  it("shows everything when maxOptions exceeds the item count", () => {
    render(
      <PollOptionList question="q" maxOptions={10}>
        {items}
      </PollOptionList>,
    );
    expect(screen.getAllByText(/^[a-d]$/)).toHaveLength(4);
  });

  it("exports its css as a non-empty string", () => {
    expect(pollOptionListCss.length).toBeGreaterThan(0);
  });
});
