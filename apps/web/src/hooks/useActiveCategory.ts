import { useEffect, useState } from 'react';
import type { MenuCategoryGroup } from '@perdiem/shared';

/**
 * Tracks which category section is currently in view.
 *
 * Uses IntersectionObserver rather than a scroll listener: the browser does the
 * geometry off the main thread, so the tab highlight stays smooth while
 * scrolling a long menu.
 *
 * @param categories The rendered categories, in display order.
 * @returns The id of the section currently considered active.
 */
export function useActiveCategory(categories: MenuCategoryGroup[]): string | null {
  const [activeId, setActiveId] = useState<string | null>(null);

  useEffect(() => {
    if (categories.length === 0) {
      setActiveId(null);
      return;
    }

    setActiveId(categories[0]?.id ?? null);

    const sections = categories
      .map((category) => document.getElementById(`category-${category.id}`))
      .filter((element): element is HTMLElement => element !== null);

    if (sections.length === 0) return;

    // The observation band sits just below the sticky header and stops well
    // short of the viewport bottom, so "active" means the section heading the
    // user is actually reading — not whichever section happens to be visible
    // at the very bottom of a tall screen.
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        const topMost = visible[0]?.target.id;
        if (topMost) setActiveId(topMost.replace(/^category-/, ''));
      },
      { rootMargin: '-140px 0px -65% 0px', threshold: 0 },
    );

    for (const section of sections) observer.observe(section);

    return () => observer.disconnect();
  }, [categories]);

  return activeId;
}
