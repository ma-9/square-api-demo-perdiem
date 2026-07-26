import { CATEGORY_SIDEBAR_CLASS } from './CategorySidebar';

const SHIMMER =
  'animate-shimmer bg-[linear-gradient(100deg,var(--surface-2)_30%,var(--border)_50%,var(--surface-2)_70%)] bg-[length:200%_100%]';

/**
 * Placeholder for the category navigation, matching its container so the layout
 * doesn't shift when the real categories arrive.
 */
export function CategorySidebarSkeleton({ count = 5 }: { count?: number }) {
  return (
    <aside className={CATEGORY_SIDEBAR_CLASS} aria-hidden="true">
      <div className={`mb-3 hidden h-3 w-24 rounded-chip desk:block ${SHIMMER}`} />

      <div className="flex flex-row gap-2 overflow-hidden desk:flex-col desk:gap-1">
        {Array.from({ length: count }, (_, index) => (
          <div
            key={index}
            className={`h-9 w-24 shrink-0 rounded-pill desk:h-11 desk:w-full desk:rounded-field ${SHIMMER}`}
          />
        ))}
      </div>
    </aside>
  );
}
