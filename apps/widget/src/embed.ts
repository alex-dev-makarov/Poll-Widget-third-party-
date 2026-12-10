import { mountPollWidget, parseMax } from "./mount";

const params = new URLSearchParams(location.search);
const pollId = params.get("poll") ?? "";
const root = document.getElementById("root");

if (root && /^[\w-]+$/.test(pollId)) {
  mountPollWidget(root, {
    apiBase: location.origin,
    pollId,
    maxOptions: parseMax(params.get("max")),
  });

  if (parent !== window) {
    const report = () =>
      parent.postMessage(
        {
          type: "poll-widget:resize",
          pollId,
          height: Math.ceil(document.body.getBoundingClientRect().height),
        },
        "*",
      );
    new ResizeObserver(report).observe(document.body);
    report();
  }
}
