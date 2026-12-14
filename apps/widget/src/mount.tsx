import { createRoot } from "react-dom/client";

import { createAuth } from "../auth";

import { Poll, pollStyles } from "./components/Poll";

export type MountOptions = {
  apiBase: string;
  pollId: string;
  maxOptions?: number;
};

export function mountPollWidget(
  target: HTMLElement,
  { apiBase, pollId, maxOptions }: MountOptions,
) {
  const style = document.createElement("style");
  style.textContent = pollStyles;
  const holder = document.createElement("div");
  target.append(style, holder);

  const root = createRoot(holder);
  const auth = createAuth(`${apiBase}/api/identity`);
  root.render(
    <Poll
      serverUrl={`${apiBase}/api/polls/${encodeURIComponent(pollId)}`}
      auth={auth}
      maxOptions={maxOptions}
    />,
  );
  return root;
}

export function parseMax(value: string | null | undefined): number | undefined {
  const n = Number(value);
  return Number.isInteger(n) && n > 0 ? n : undefined;
}
