import { createRoot } from "react-dom/client";

import { createAuth, type TAuth } from "./api";
import { Poll, pollStyles } from "./components/Poll";

export type MountOptions = {
  target: HTMLElement;
  apiBase: string;
  pollId: string;
  maxOptions?: number;
};

let auth: TAuth | undefined;

const getAuth = ({ apiBase }: { apiBase: string }) =>
  (auth ??= createAuth({ identityUrl: `${apiBase}/api/identity` }));

export function mountPollWidget({
  target,
  apiBase,
  pollId,
  maxOptions,
}: MountOptions) {
  const style = document.createElement("style");
  style.textContent = pollStyles;
  const holder = document.createElement("div");
  target.append(style, holder);

  const root = createRoot(holder);
  root.render(
    <Poll
      serverUrl={`${apiBase}/api/polls/${encodeURIComponent(pollId)}`}
      auth={getAuth({ apiBase })}
      maxOptions={maxOptions}
    />,
  );
  return root;
}
