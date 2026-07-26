import { Button } from '../Button';
import { StateLayout } from './StateLayout';

interface ErrorStateProps {
  message: string;
  onRetry: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <StateLayout role="alert">
      <div
        className="mb-4 inline-grid h-[92px] w-[92px] place-items-center rounded-full bg-[color-mix(in_srgb,var(--danger)_14%,var(--surface))] text-[2.6rem]"
        aria-hidden="true"
      >
        ⚠️
      </div>
      <p className="m-0 mb-2 text-[1.2rem] font-extrabold text-danger">Something went wrong</p>
      <p className="m-0 mb-4 text-[0.95rem] leading-relaxed">{message}</p>
      <Button onClick={onRetry}>Try again</Button>
    </StateLayout>
  );
}
