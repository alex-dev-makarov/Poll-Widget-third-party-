import { useEffect, useMemo, useState } from "react";

import { createApi, type TAuth, type TPollView } from "../api";
import { deriveOptions, type TPollOptionState } from "../lib/derive-options";

export type { TPollOptionState };

export type TPollStatus = "loading" | "ready" | "error";

export type TUsePoll = {
  status: TPollStatus;
  question: string | null;
    options: TPollOptionState[];
  totalVotes: number;
  notice: string | null;
  toggleOption: (args: { optionId: string; isSelected: boolean }) => void;
};

const confirmedIds = (poll: TPollView) =>
  poll.options.filter((o) => o.userVotedForOption).map((o) => o.id);

export function usePoll({
  serverUrl,
  auth,
}: {
  serverUrl: string;
  auth: TAuth;
}): TUsePoll {
  const api = useMemo(() => createApi({ serverUrl, auth }), [serverUrl, auth]);

  const [status, setStatus] = useState<TPollStatus>("loading");
  const [poll, setPoll] = useState<TPollView | null>(null);
  const [selectedOptions, setSelectedOptions] = useState<string[]>([]);
  const [pending, setPending] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    api
      .getPoll()
      .then((fresh) => {
        if (cancelled) return;
        setPoll(fresh);
        setSelectedOptions(confirmedIds(fresh));
        setStatus("ready");
      })
      .catch(() => !cancelled && setStatus("error"));
    return () => {
      cancelled = true;
    };
  }, [api]);

  async function toggleOption({
    optionId,
    isSelected,
  }: {
    optionId: string;
    isSelected: boolean;
  }) {
    if (pending.includes(optionId)) return;

    setSelectedOptions((prev) =>
      isSelected ? [...prev, optionId] : prev.filter((id) => id !== optionId),
    );
    setPending((prev) => [...prev, optionId]);
    setNotice(null);

    try {
      setPoll(await (isSelected ? api.vote(optionId) : api.unvote(optionId)));
    } catch {
      setNotice("Could not save your vote. Showing the latest results.");
      try {
        const fresh = await api.getPoll();
        setPoll(fresh);
        setSelectedOptions(confirmedIds(fresh));
      } catch {
        setStatus("error");
      }
    } finally {
      setPending((prev) => prev.filter((id) => id !== optionId));
    }
  }

  if (!poll) {
    return {
      status,
      question: null,
      options: [],
      totalVotes: 0,
      notice,
      toggleOption: () => {},
    };
  }

  const { options, totalVotes } = deriveOptions(poll, selectedOptions);

  return {
    status,
    question: poll.question,
    options,
    totalVotes,
    notice,
    toggleOption: (args) => void toggleOption(args),
  };
}
