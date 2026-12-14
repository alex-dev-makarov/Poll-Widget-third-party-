import { isValidPollId, parseMax } from "./lib/poll-id";
import { mountPollWidget } from "./mount";

const script = document.currentScript as HTMLScriptElement | null;

if (script) {
  const apiBase = new URL(script.src).origin;
  for (const target of document.querySelectorAll<HTMLElement>(
    '[data-poll-widget][data-mode="inline"]',
  )) {
    const pollId = target.dataset.poll;
    if (isValidPollId(pollId)) {
      mountPollWidget({
        target,
        apiBase,
        pollId,
        maxOptions: parseMax(target.dataset.maxOptions),
      });
    }
  }
}
