import { Children, useRef, type ReactNode } from 'react';

import { useFlipList } from '../../hooks';

import css from './PollOptionList.css';
export const pollOptionListCss = css;

export type PollOptionListProps = {
  question: string;
  maxOptions?: number;
  children: ReactNode;
};

export function PollOptionList({ question, maxOptions, children }: PollOptionListProps) {
  const listRef = useRef<HTMLDivElement>(null);
  useFlipList(listRef);

  const items = Children.toArray(children);
  const visible = maxOptions === undefined ? items : items.slice(0, maxOptions);

  return (
    <div>
      <h3 className="pw-title">{question}</h3>
      <div className="pw-list" ref={listRef} role="group" aria-label={question}>
        {visible}
      </div>
    </div>
  );
}