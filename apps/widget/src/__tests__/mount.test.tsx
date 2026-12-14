import { act } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const poll = vi.hoisted(() => ({ props: [] as any[] }));

vi.mock("../components/Poll", () => ({
  pollStyles: "/* styles */",
  Poll: (props: unknown) => {
    poll.props.push(props);
    return <div data-testid="poll" />;
  },
}));

import { mountPollWidget } from "../mount";

let target: HTMLElement;

beforeEach(() => {
  poll.props.length = 0;
  target = document.createElement("div");
  document.body.append(target);
});

afterEach(() => target.remove());

const mount = async (options: Partial<Parameters<typeof mountPollWidget>[0]> = {}) => {
  let root!: ReturnType<typeof mountPollWidget>;
  await act(async () => {
    root = mountPollWidget({
      target,
      apiBase: "http://api.test",
      pollId: "frameworks",
      ...options,
    });
  });
  return root;
};

describe("mountPollWidget", () => {
  it("appends a style element with the widget css", async () => {
    await mount();
    expect(target.querySelector("style")?.textContent).toBe("/* styles */");
  });

  it("renders the poll into a holder inside the target", async () => {
    await mount();
    expect(target.querySelector("div [data-testid='poll']")).not.toBeNull();
  });

  it("does not remove existing target content", async () => {
    target.innerHTML = "<p id='keep'>x</p>";
    await mount();
    expect(target.querySelector("#keep")).not.toBeNull();
  });

  it("builds serverUrl from apiBase and an encoded pollId", async () => {
    await mount({ pollId: "a b" });
    expect(poll.props[0].serverUrl).toBe("http://api.test/api/polls/a%20b");
  });

  it("passes maxOptions through", async () => {
    await mount({ maxOptions: 3 });
    expect(poll.props[0].maxOptions).toBe(3);
  });

  it("leaves maxOptions undefined when omitted", async () => {
    await mount();
    expect(poll.props[0].maxOptions).toBeUndefined();
  });

  it("shares one auth between widgets on the same apiBase", async () => {
    await mount();
    await mount();
    expect(poll.props[0].auth).toBe(poll.props[1].auth);
  });

  it("uses separate auth per apiBase", async () => {
    await mount({ apiBase: "http://one.test" });
    await mount({ apiBase: "http://two.test" });
    expect(poll.props[0].auth).not.toBe(poll.props[1].auth);
  });

  it("returns a root that can unmount the widget", async () => {
    const root = await mount();
    await act(async () => root.unmount());
    expect(target.querySelector("[data-testid='poll']")).toBeNull();
  });
});
