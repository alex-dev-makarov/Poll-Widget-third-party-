import type { PollMeta } from "../store.js";

export const SEED_POLL: PollMeta = {
  id: "frameworks",
  question: "Which UI framework do you reach for first?",
  options: [
    { id: "react", label: "React" },
    { id: "vue", label: "Vue" },
    { id: "svelte", label: "Svelte" },
    { id: "vanilla", label: "Vanilla JS" },
  ],
};

export const SEED_DEMO_VOTES: Record<string, number> = { react: 16, vue: 16 };
