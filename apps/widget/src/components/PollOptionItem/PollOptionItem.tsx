import css from './PollOptionItem.css';
export const pollOptionItemCss = css;

export type TPollOptionItemProps = {
  id: string;
  label: string;
  count: number;
  percent: number;
  isSelected: boolean;
  onSelectionChange: (isSelected: boolean) => void;
};

export function PollOptionItem({
  id,
  label,
  count,
  percent,
  isSelected,
  onSelectionChange,
}: TPollOptionItemProps) {
  return (
    <label className="pw-option" data-option-id={id}>
      <span
        className="pw-bar"
        role="progressbar"
        aria-label={`${label}: ${percent}%`}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        style={{ transform: `scaleX(${percent / 100})` }}
      />
      <input
        type="checkbox"
        checked={isSelected}
        onChange={(event) => onSelectionChange(event.target.checked)}
      />
      <span className="pw-label">{label}</span>
      <span className="pw-count">{count}</span>
      <span className="pw-percent">{percent}%</span>
    </label>
  );
}
