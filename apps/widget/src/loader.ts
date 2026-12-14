import { isValidPollId } from "./lib/poll-id";

const script = document.currentScript as HTMLScriptElement | null;

if (script) {
  const origin = new URL(script.src).origin;

  function mountIframe(node: HTMLElement) {
    const pollId = node.dataset.poll;
    if (!isValidPollId(pollId)) return;

    const url = new URL("/w/embed.html", origin);
    url.searchParams.set("poll", pollId);

    if (node.dataset.maxOptions)
      url.searchParams.set("max", node.dataset.maxOptions);

    const frame = document.createElement("iframe");
    frame.src = url.href;
    frame.title = "Poll";
    frame.style.cssText = "border:0;width:100%;height:200px;display:block";
    node.replaceChildren(frame);
  }

  window.addEventListener("message", (event) => {
    if (event.origin !== origin) return;

    const data = event.data as { type?: unknown; height?: unknown } | null;

    if (data?.type !== "poll-widget:resize" || typeof data.height !== "number")
      return;

    const frame = [...document.querySelectorAll("iframe")].find(
      (f) => f.contentWindow === event.source,
    );
    if (!frame) return;

    frame.style.height = `${Math.min(Math.max(data.height, 40), 2100)}px`;
  });

  function init() {
    let needsInline = false;
    for (const node of document.querySelectorAll<HTMLElement>(
      "[data-poll-widget]",
    )) {
      const mode = node.dataset.mode ?? "iframe";

      if (mode === "inline") needsInline = true;
      else mountIframe(node);
    }

    if (needsInline) {
      const s = document.createElement("script");
      s.src = `${origin}/w/inline.js`;
      document.head.append(s);
    }
  }

  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", init);
  else init();
}
