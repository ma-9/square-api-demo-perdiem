import type { StateAction } from '../../types/ui';
import { Button } from '../Button';
import { StateLayout } from './StateLayout';

interface EmptyStateProps {
  title: string;
  message: string;
  emoji?: string;
  action?: StateAction;
}

export function EmptyState({ title, message, emoji = '🍽️', action }: EmptyStateProps) {
  return (
    <StateLayout>
      <div className="mb-4 inline-grid h-[92px] w-[92px] place-items-center rounded-full bg-surface-2 text-[2.6rem]" aria-hidden="true">
        {emoji}
      </div>
      <p className="m-0 mb-2 text-[1.2rem] font-extrabold text-ink">{title}</p>
      <p className="m-0 mb-4 text-[0.95rem] leading-relaxed">{message}</p>
      {action && <Button onClick={action.onClick}>{action.label}</Button>}
    </StateLayout>
  );
}
