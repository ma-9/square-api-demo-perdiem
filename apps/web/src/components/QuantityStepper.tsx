import { MinusIcon, PlusIcon } from './icons';

interface QuantityStepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
}

const STEP_BTN =
  'grid place-items-center w-8 h-8 rounded-full border-0 bg-surface-2 text-ink cursor-pointer transition-colors hover:enabled:bg-line disabled:opacity-40 disabled:cursor-not-allowed';

export function QuantityStepper({ value, onChange, min = 1, max = 99 }: QuantityStepperProps) {
  return (
    <div className="inline-flex items-center gap-2 border border-line rounded-pill p-1">
      <button
        type="button"
        className={STEP_BTN}
        aria-label="Decrease quantity"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
      >
        <MinusIcon />
      </button>
      <span className="min-w-[26px] text-center font-bold" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className={STEP_BTN}
        aria-label="Increase quantity"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
      >
        <PlusIcon />
      </button>
    </div>
  );
}
