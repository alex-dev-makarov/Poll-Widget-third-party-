import { isValidPollId, parseMax } from "./lib/poll-id";
import { mountPollWidget } from "./mount";

const params = new URLSearchParams(location.search);
const pollId = params.get("poll") ?? "";
const target = document.getElementById("root");

if (target && isValidPollId(pollId)) {
  mountPollWidget({
    target,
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
