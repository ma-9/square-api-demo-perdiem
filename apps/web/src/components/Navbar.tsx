import type { Location } from '@perdiem/shared';
import type { Theme } from '../hooks/useTheme';
import { CartBadge } from './CartBadge';
import { LocationSelector } from './LocationSelector';
import { SearchBar } from './SearchBar';
import { ThemeToggle } from './ThemeToggle';

interface NavbarProps {
  brand: string;
  theme: Theme;
  onToggleTheme: () => void;
  cartCount: number;
  showSearch: boolean;
  query: string;
  onQueryChange: (value: string) => void;
  resultCount: number;
  showLocation: boolean;
  locations: Location[];
  selectedId: string | null;
  onSelectLocation: (id: string) => void;
  locationsLoading: boolean;
}

/**
 * Sticky top navigation. Search is the primary element (it grows to fill the
 * bar), followed by the location selector, cart badge and theme toggle; on
 * mobile the search drops to its own row beneath the brand.
 */
export function Navbar({
  brand,
  theme,
  onToggleTheme,
  cartCount,
  showSearch,
  query,
  onQueryChange,
  resultCount,
  showLocation,
  locations,
  selectedId,
  onSelectLocation,
  locationsLoading,
}: NavbarProps) {
  const [firstWord, ...rest] = brand.split(' ');

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-[color-mix(in_srgb,var(--surface)_88%,transparent)] shadow-sm backdrop-blur-[14px] backdrop-saturate-[1.4]">
      <div className="mx-auto flex min-h-[var(--navbar-h)] max-w-shell flex-wrap items-center gap-2 px-3 py-2 pt-[max(8px,env(safe-area-inset-top))] nav:gap-3 nav:px-4 nav:py-3">
        <span className="inline-flex shrink-0 items-center gap-2 font-bold tracking-[-0.01em] text-ink">
          <span
            className="grid h-8 w-8 place-items-center rounded-[10px] bg-[linear-gradient(135deg,var(--brand),var(--brand-hover))] text-base font-extrabold text-white shadow-[inset_0_0_0_1px_rgb(255_255_255/14%)]"
            aria-hidden="true"
          >
            P
          </span>
          <span className="whitespace-nowrap font-display text-[1.1rem] tracking-[-0.01em] nav:text-[1.25rem]">
            {firstWord} <b className="font-extrabold">{rest.join(' ')}</b>
          </span>
        </span>

        {showSearch && (
          <div className="order-10 grow basis-full nav:order-none nav:mx-3 nav:max-w-[560px] nav:basis-auto">
            <SearchBar value={query} onChange={onQueryChange} resultCount={resultCount} />
          </div>
        )}

        <div className="ml-auto flex items-center gap-2">
          {showLocation && (
            <LocationSelector
              locations={locations}
              selectedId={selectedId}
              onSelect={onSelectLocation}
              disabled={locationsLoading}
            />
          )}
          <CartBadge count={cartCount} />
          <ThemeToggle theme={theme} onToggle={onToggleTheme} />
        </div>
      </div>
    </header>
  );
}
