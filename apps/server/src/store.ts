export type PollOption = { id: string; label: string };

export type PollMeta = {
  id: string;
  question: string;
  options: PollOption[];
};

export type Vote = {
  id: string;
  userId: string;
  optionId: string;
  createdAt: number;
};

export type PollView = {
  id: string;
  question: string;
  lastUpdated: number;
  totalVotes: number;
  options: (PollOption & { count: number; userVotedForOption: boolean })[];
};

export type VoteResult = PollView | "poll_not_found" | "option_not_found";

export interface Store {
  getPoll(args: { pollId: string; userId?: string | null }): Promise<PollView | null>;
  vote(args: { pollId: string; optionId: string; userId: string }): Promise<VoteResult>;
  unvote(args: { pollId: string; optionId: string; userId: string }): Promise<VoteResult>;
}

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
