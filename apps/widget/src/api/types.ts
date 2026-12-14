export type TPollOption = {
  id: string;
  label: string;
  count: number;
  userVotedForOption: boolean;
};

export type TPollView = {
  id: string;
  question: string;
  lastUpdated: number;
  totalVotes: number;
  options: TPollOption[];
};

export type TPollApi = {
  getPoll(): Promise<TPollView>;
  vote(optionId: string): Promise<TPollView>;
  unvote(optionId: string): Promise<TPollView>;
};

export type TAuth = {
  getToken(): Promise<string>;
  reset(): void;
};
