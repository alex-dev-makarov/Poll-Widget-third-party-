import { randomUUID } from "node:crypto";

import { PollMeta, SEED_POLL, Store, Vote, VoteResult } from "./store";

export class MemoryStore implements Store {
  private polls = new Map<string, PollMeta>([[SEED_POLL.id, SEED_POLL]]);

  private votes: Vote[] = [];
  private lastUpdated = new Map<string, number>([[SEED_POLL.id, Date.now()]]);

  private view(poll: PollMeta, userId: string | null) {
    const optionIds = new Set(poll.options.map((option) => option.id));
    const pollVotes = this.votes.filter(({ optionId }) =>
      optionIds.has(optionId),
    );
    console.log({ pollVotes, polls: this.polls, votes: this.votes });

    return {
      id: poll.id,
      lastUpdated: this.lastUpdated.get(poll.id) ?? 0,
      question: poll.question,
      totalVotes: new Set(pollVotes.map((vote) => vote.userId)).size,
      options: poll.options.map((option) => ({
        ...option,
        count: pollVotes.filter((vote) => vote.optionId === option.id).length,
        userVotedForOption:
          userId !== null &&
          pollVotes.some(
            (vote) => vote.optionId === option.id && vote.userId === userId,
          ),
      })),
    };
  }

  async getPoll(pollId: string, userId: string | null) {
    const poll = this.polls.get(pollId);
    return poll ? this.view(poll, userId) : null;
  }

  async vote(pollId: string, optionId: string, userId: string) {
    const poll = this.polls.get(pollId);
    if (!poll) return "poll_not_found";
    if (!poll.options.some((o) => o.id === optionId)) return "option_not_found";

    const votedAgain = this.votes.some(
      (vote) => vote.optionId === optionId && vote.userId === userId,
    );

    if (!votedAgain) {
      this.votes.push({
        id: randomUUID(),
        userId,
        optionId,
        createdAt: Date.now(),
      });
      this.lastUpdated.set(pollId, Date.now());
    }

    return this.view(poll, userId);
  }

  async unvote(pollId: string, optionId: string, userId: string) {
    const poll = this.polls.get(pollId);
    if (!poll) return "poll_not_found";
    if (!poll.options.some((o) => o.id === optionId)) return "option_not_found";

    const prevLength = this.votes.length;
    this.votes = this.votes.filter(
      (vote) => vote.optionId === optionId && vote.userId === userId,
    );

    if (this.votes.length !== prevLength)
      this.lastUpdated.set(pollId, Date.now());

    return this.view(poll, userId);
  }
}
