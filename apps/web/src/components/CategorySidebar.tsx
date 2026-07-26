import type { CategorySummary } from '@perdiem/shared';
import { categoryIcon } from '../utils/categoryIcon';

interface CategorySidebarProps {
  categories: CategorySummary[];
  activeId: string | null;
  onSelect: (id: string) => void;
}

/** The `<aside>` container: horizontal pill rail on mobile, vertical card on
 *  desktop. Shared with the loading skeleton so it occupies identical space. */
export const CATEGORY_SIDEBAR_CLASS = [
  '-mx-4 mb-4 border-b border-line bg-[color-mix(in_srgb,var(--paper)_90%,transparent)] px-4 py-3 backdrop-blur-[8px]',
  'nav:sticky nav:top-[var(--navbar-h)] nav:z-30',
  'desk:sticky desk:top-[calc(var(--navbar-h)+24px)] desk:z-auto desk:m-0 desk:flex desk:max-h-[calc(100vh-var(--navbar-h)-32px)] desk:flex-col desk:gap-2 desk:overflow-y-auto desk:rounded-card desk:border desk:bg-surface desk:p-4 desk:shadow-sm desk:backdrop-blur-none',
].join(' ');

const LINK_CLASS = [
  'group shrink-0 inline-flex items-center gap-2 cursor-pointer whitespace-nowrap rounded-pill border border-line bg-surface px-3.5 py-2 font-semibold text-ink-soft transition-[background-color,color,border-color] duration-150',
  'hover:border-brand hover:text-brand',
  'aria-[current=true]:border-brand aria-[current=true]:bg-brand aria-[current=true]:text-brand-contrast',
  'desk:w-full desk:gap-3 desk:whitespace-normal desk:rounded-field desk:border-0 desk:bg-transparent desk:px-3 desk:py-2.5 desk:text-left',
  'desk:hover:border-transparent desk:hover:bg-surface-2 desk:hover:text-ink',
  'desk:aria-[current=true]:border-transparent desk:aria-[current=true]:bg-brand-soft desk:aria-[current=true]:text-brand',
].join(' ');

/**
 * Category navigation. One component, two CSS-driven layouts: a sticky vertical
 * card on desktop, and a horizontally-scrolling pill rail on smaller screens (a
 * drawer would read as page navigation, not category filtering). The single
 * `<nav>` keeps one landmark; the active category is highlighted from scroll.
 */
export function CategorySidebar({ categories, activeId, onSelect }: CategorySidebarProps) {
  const total = categories.reduce((sum, category) => sum + category.item_count, 0);

  return (
    <aside className={CATEGORY_SIDEBAR_CLASS}>
      <p className="hidden text-[0.78rem] font-extrabold uppercase tracking-[0.08em] text-muted desk:block">
        Categories
      </p>

      <nav
        aria-label="Menu categories"
        className="flex flex-row gap-2 overflow-x-auto [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden desk:flex-col desk:gap-1 desk:overflow-visible"
      >
        {categories.map((category) => (
          <button
            key={category.id}
            type="button"
            className={LINK_CLASS}
            aria-current={category.id === activeId ? 'true' : undefined}
            onClick={() => onSelect(category.id)}
          >
            <span className="text-base leading-none desk:grid desk:h-[30px] desk:w-[30px] desk:place-items-center desk:rounded-chip desk:bg-surface-2 desk:group-[[aria-current=true]]:bg-surface" aria-hidden="true">
              {categoryIcon(category.name)}
            </span>
            <span className="min-w-0 desk:flex-1">{category.name}</span>
            <span className="shrink-0 rounded-pill bg-surface-2 px-2 py-px text-[0.78rem] font-bold text-muted group-[[aria-current=true]]:bg-white/20 group-[[aria-current=true]]:text-brand-contrast desk:group-[[aria-current=true]]:bg-surface desk:group-[[aria-current=true]]:text-brand">
              {category.item_count}
            </span>
          </button>
        ))}
      </nav>

      <div className="hidden desk:mt-auto desk:flex desk:items-center desk:gap-3 desk:rounded-field desk:bg-[linear-gradient(135deg,var(--brand-soft),transparent)] desk:p-3">
        <span className="grid h-[38px] w-[38px] place-items-center rounded-full bg-surface text-[1.2rem] shadow-sm" aria-hidden="true">
          🍽️
        </span>
        <div>
          <p className="m-0 text-[0.9rem] font-bold">{total} dishes</p>
          <p className="m-0 text-[0.78rem] text-muted">Freshly made to order</p>
        </div>
      </div>
    </aside>
  );
}
