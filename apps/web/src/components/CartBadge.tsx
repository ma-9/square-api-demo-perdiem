import { CartIcon } from './icons';

export function CartBadge({ count }: { count: number }) {
  return (
    <div
      className="relative inline-grid place-items-center w-10 h-10 rounded-full border border-line bg-surface text-ink-soft"
      aria-label={`Cart: ${count} ${count === 1 ? 'item' : 'items'}`}
    >
      <CartIcon />
      {count > 0 && (
        <span
          className="absolute -top-[5px] -right-[5px] min-w-[19px] h-[19px] px-[5px] grid place-items-center rounded-pill bg-brand text-brand-contrast text-[0.68rem] font-extrabold shadow-[0_0_0_2px_var(--surface)] animate-pop"
          aria-hidden="true"
        >
          {count}
        </span>
      )}
    </div>
  );
}
