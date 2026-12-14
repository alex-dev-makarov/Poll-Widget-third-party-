import type { TAuth } from "../api";
import { usePoll } from "../hooks";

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

export function Poll({ serverUrl, auth, maxOptions }: TPollProps) {
  const { status, question, options, totalVotes, notice, toggleOption } =
    usePoll({ serverUrl, auth });

  if (question === null) {
    return (
      <div className="pw-root">
        <p>{status === "error" ? "Could not load the poll." : "Loading…"}</p>
      </div>
    );
  }

  return (
    <div className="pw-root">
      <PollOptionList question={question} maxOptions={maxOptions}>
        {options.map((option) => (
          <PollOptionItem
            key={option.id}
            id={option.id}
            label={option.label}
            count={option.count}
            percent={option.percent}
            isSelected={option.isSelected}
            onSelectionChange={(isSelected) =>
              toggleOption({ optionId: option.id, isSelected })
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
