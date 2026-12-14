import type { TPollView } from "../api";

export type TPollOptionState = {
  id: string;
  label: string;
  count: number;
  percent: number;
  isSelected: boolean;
};

export type TDerivedOptions = {
  options: TPollOptionState[];
  totalVotes: number;
};

const toPercent = (count: number, totalVotes: number) =>
  totalVotes > 0 ? Math.min(100, Math.round((count / totalVotes) * 100)) : 0;

export function deriveOptions(
  poll: TPollView,
  selectedIds: readonly string[],
): TDerivedOptions {
  const selected = new Set(selectedIds);
  const hadVoted = poll.options.some((o) => o.userVotedForOption);
  const totalVotes =
    poll.totalVotes + (selected.size > 0 ? 1 : 0) - (hadVoted ? 1 : 0);

  const options = poll.options
    .map(({ id, label, count, userVotedForOption }) => {
      const isSelected = selected.has(id);
      const othersCount = count - (userVotedForOption ? 1 : 0);
      const adjusted = othersCount + (isSelected ? 1 : 0);
      return {
        id,
        label,
        isSelected,
        count: adjusted,
        percent: toPercent(adjusted, totalVotes),
      };
    })
    .sort((a, b) => b.count - a.count);

  return { options, totalVotes };
}
