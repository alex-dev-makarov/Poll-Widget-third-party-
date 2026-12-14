import { useLayoutEffect, useRef, type RefObject } from "react";

const DURATION_MS = 250;
const KEY_ATTR = "data-option-id";

const prefersReducedMotion = () =>
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function useFlipList(listRef: RefObject<HTMLElement | null>) {
  const tops = useRef(new Map<string, number>());

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const animate = !prefersReducedMotion();
    const next = new Map<string, number>();

    for (const child of Array.from(list.children)) {
      if (!(child instanceof HTMLElement)) continue;
      const key = child.getAttribute(KEY_ATTR);
      if (key === null) continue;

      const top = child.offsetTop;
      next.set(key, top);

      const previous = tops.current.get(key);
      if (!animate || previous === undefined || previous === top) continue;

      child.style.transition = "none";
      child.style.transform = `translateY(${previous - top}px)`;
      void child.offsetHeight;
      child.style.transition = `transform ${DURATION_MS}ms ease`;
      child.style.transform = "";
      child.addEventListener(
        "transitionend",
        () => {
          child.style.transition = "";
        },
        { once: true },
      );
    }

    tops.current = next;
  });
}
