import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PollOptionList } from "../../components/PollOptionList";

const ROW = 40;
Object.defineProperty(HTMLElement.prototype, "offsetTop", {
  configurable: true,
  get(this: HTMLElement) {
    return this.parentElement
      ? Array.from(this.parentElement.children).indexOf(this) * ROW
      : 0;
  },
});

const rows = (ids: string[]) =>
  ids.map((id) => (
    <div key={id} data-option-id={id}>
      {id}
    </div>
  ));

const el = (container: HTMLElement, id: string) =>
  container.querySelector<HTMLElement>(`[data-option-id="${id}"]`)!;

afterEach(() => vi.unstubAllGlobals());

describe("useFlipList", () => {
  it("animates only moved items, using transform", () => {
    const { container, rerender } = render(
      <PollOptionList question="q">{rows(["a", "b", "c"])}</PollOptionList>,
    );
    expect(el(container, "a").classList.contains("pw-flip")).toBe(false);

    rerender(<PollOptionList question="q">{rows(["b", "a", "c"])}</PollOptionList>);

    expect(el(container, "a").classList.contains("pw-flip")).toBe(true);
    expect(el(container, "b").classList.contains("pw-flip")).toBe(true);
    expect(el(container, "c").classList.contains("pw-flip")).toBe(false);
  });

  it("does not animate on first render", () => {
    const { container } = render(
      <PollOptionList question="q">{rows(["a", "b"])}</PollOptionList>,
    );
    expect(el(container, "a").classList.contains("pw-flip")).toBe(false);
  });

  it("skips animation when the user prefers reduced motion", () => {
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const { container, rerender } = render(
      <PollOptionList question="q">{rows(["a", "b"])}</PollOptionList>,
    );
    rerender(<PollOptionList question="q">{rows(["b", "a"])}</PollOptionList>);
    expect(el(container, "a").classList.contains("pw-flip")).toBe(false);
  });
});
