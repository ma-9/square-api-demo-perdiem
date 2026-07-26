import { SearchIcon } from './icons';

interface SearchBarProps {
  value: string;
  onChange: (value: string) => void;
  resultCount: number;
}

/**
 * Typing is debounced in `useMenuPage` and sent to `/api/catalog?q=`, which
 * filters the location's cached menu on the server — so search exercises the
 * real backend without an extra Square call. The result count is announced
 * politely so screen reader users learn the list changed.
 */
export function SearchBar({ value, onChange, resultCount }: SearchBarProps) {
  return (
    <div className="relative w-full">
      <label className="sr-only" htmlFor="menu-search">
        Search the menu
      </label>
      <span className="pointer-events-none absolute left-4 top-1/2 grid -translate-y-1/2 place-items-center text-muted">
        <SearchIcon />
      </span>
      <input
        id="menu-search"
        type="search"
        inputMode="search"
        placeholder="Search dishes, drinks, ingredients…"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="min-h-[46px] w-full rounded-pill border border-transparent bg-surface-2 px-11 py-3 text-base text-ink placeholder:text-muted transition-[background-color,border-color,box-shadow] duration-150 focus:border-brand focus:bg-surface focus:shadow-[0_0_0_4px_var(--brand-soft)] focus:outline-none"
      />
      {value && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => onChange('')}
          className="absolute right-1.5 top-1/2 h-[34px] w-[34px] -translate-y-1/2 cursor-pointer rounded-full border-0 bg-surface text-[1.1rem] leading-none text-ink transition-colors hover:bg-line"
        >
          ×
        </button>
      )}

      <p className="sr-only" role="status" aria-live="polite">
        {value ? `${resultCount} ${resultCount === 1 ? 'item' : 'items'} matching ${value}` : ''}
      </p>
    </div>
  );
}
