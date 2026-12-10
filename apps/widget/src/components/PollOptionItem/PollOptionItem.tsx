import css from './PollOptionItem.css';
export const pollOptionItemCss = css;

export type TPollOptionItemProps = {
  id: string;
  label: string;
  count: number;
  isSelected: boolean;
  onSelectionChange: (isSelected: boolean) => void;
};

export function PollOptionItem({
  id,
  label,
  count,
  isSelected,
  onSelectionChange,
}: TPollOptionItemProps) {
  return (
    <label className="pw-option" data-option-id={id}>
      <input
        type="checkbox"
        checked={isSelected}
        onChange={(event) => onSelectionChange(event.target.checked)}
      />
      <span className="pw-label">{label}</span>
      <span className="pw-count">{count}</span>
    </label>
  );
}
