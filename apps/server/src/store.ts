export type PollOption = { id: string; label: string };

export type PollMeta = {
  id: string;
  question: string;
  options: PollOption[];
};

export type PollView = {
  id: string;
  question: string;
  lastUpdated: number;
  totalVotes: number;
  options: (PollOption & { count: number; userVotedForOption: boolean })[];
};

export type VoteResult = PollView | "poll_not_found" | "option_not_found";

export type GetPollArgs = { pollId: string; userId?: string | null };
export type VoteArgs = { pollId: string; optionId: string; userId: string };

export interface Store {
  getPoll(args: GetPollArgs): Promise<PollView | null>;
  vote(args: VoteArgs): Promise<VoteResult>;
  unvote(args: VoteArgs): Promise<VoteResult>;
}
