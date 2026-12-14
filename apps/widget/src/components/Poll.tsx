import { useEffect, useMemo, useState } from "react";

import { createApi, type TAuth, type TPollView } from "../api";

import { PollOptionItem, pollOptionItemCss } from "./PollOptionItem";
import { PollOptionList, pollOptionListCss } from "./PollOptionList";

import pollCss from "./Poll.css";

export const pollStyles = [pollCss, pollOptionListCss, pollOptionItemCss].join(
  "\n",
);
export type TPollProps = {
  serverUrl: string;
  auth: TAuth;
  maxOptions?: number;
};

const confirmedIds = (poll: TPollView) =>
  poll.options.filter((o) => o.userVotedForOption).map((o) => o.id);

export function Poll({ serverUrl, auth, maxOptions }: TPollProps) {
  const api = useMemo(() => createApi({ serverUrl, auth }), [serverUrl, auth]);

  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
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

  async function handleSelectionChange({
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
    return (
      <div className="pw-root">
        <p>{status === "error" ? "Could not load the poll." : "Loading…"}</p>
      </div>
    );
  }

  const selected = new Set(selectedOptions);
  const hadVoted = poll.options.some((o) => o.userVotedForOption);
  const totalVotes =
    poll.totalVotes + (selected.size > 0 ? 1 : 0) - (hadVoted ? 1 : 0);

  return (
    <div className="pw-root">
      <PollOptionList question={poll.question} maxOptions={maxOptions}>
        {poll.options.map((option) => (
          <PollOptionItem
            key={option.id}
            id={option.id}
            label={option.label}
            count={
              option.count +
              (selected.has(option.id) ? 1 : 0) -
              (option.userVotedForOption ? 1 : 0)
            }
            isSelected={selected.has(option.id)}
            onSelectionChange={(isSelected) =>
              void handleSelectionChange({ optionId: option.id, isSelected })
            }
          />
        ))}
      </PollOptionList>
      <div className="pw-total">{totalVotes} voted</div>
      {notice && (
        <p className="pw-notice" role="status">
          {notice}
        </p>
      )}
    </div>
  );
}
