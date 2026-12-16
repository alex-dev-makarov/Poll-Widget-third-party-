import { useLayoutEffect, useRef, type RefObject } from "react";

const DURATION_MS = 250;
const KEY_ATTR = "data-option-id";

const reducedMotionQuery =
  typeof window !== "undefined" && typeof window.matchMedia === "function"
    ? window.matchMedia("(prefers-reduced-motion: reduce)")
    : null;

type Moved = { el: HTMLElement; delta: number };

export function useFlipList(listRef: RefObject<HTMLElement | null>) {
  const tops = useRef(new Map<string, number>());

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const animate = !reducedMotionQuery?.matches;
    const previousTops = tops.current;
    const nextTops = new Map<string, number>();
    const moved: Moved[] = [];

    for (const child of list.children) {
      if (!(child instanceof HTMLElement)) continue;
      const key = child.getAttribute(KEY_ATTR);
      if (key === null) continue;

      const top = child.offsetTop;
      nextTops.set(key, top);

      const previous = previousTops.get(key);
      if (animate && previous !== undefined && previous !== top) {
        moved.push({ el: child, delta: previous - top });
      }
    }
    tops.current = nextTops;

    if (moved.length === 0) return;

    for (const { el, delta } of moved) {
      el.style.transition = "none";
      el.style.transform = `translateY(${delta}px)`;
    }

    void list.offsetHeight;

    for (const { el } of moved) {
      el.style.transition = `transform ${DURATION_MS}ms ease`;
      el.style.transform = "";
      el.addEventListener(
        "transitionend",
        () => {
          el.style.transition = "";
        },
        { once: true },
      );
    }
  });
}
