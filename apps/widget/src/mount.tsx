import { createRoot } from "react-dom/client";

import { createAuth, type TAuth } from "./api";
import { Poll, pollStyles } from "./components/Poll";

export type MountOptions = {
  target: HTMLElement;
  apiBase: string;
  pollId: string;
  maxOptions?: number;
};

// One identity per API origin, shared by every widget on the page so that
// concurrent widgets don't each request a token.
const authByApiBase = new Map<string, TAuth>();

function getAuth({ apiBase }: { apiBase: string }) {
  let auth = authByApiBase.get(apiBase);
  if (!auth) {
    auth = createAuth({ identityUrl: `${apiBase}/api/identity` });
    authByApiBase.set(apiBase, auth);
  }
  return auth;
}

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
