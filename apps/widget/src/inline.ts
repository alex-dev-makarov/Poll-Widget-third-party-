import { mountPollWidget, parseMax } from './mount';

const script = document.currentScript as HTMLScriptElement | null;

if (script) {
  const apiBase = new URL(script.src).origin;
  for (const node of document.querySelectorAll<HTMLElement>('[data-poll-widget][data-mode="inline"]')) {
    const pollId = node.dataset.poll ?? '';
    if (/^[\w-]+$/.test(pollId)) {
      mountPollWidget(node, { apiBase, pollId, maxOptions: parseMax(node.dataset.maxOptions) });
    }
  }
}