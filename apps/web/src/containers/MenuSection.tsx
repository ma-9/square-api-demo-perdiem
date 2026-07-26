import type { MenuCategoryGroup } from '@perdiem/shared';
import { ProductGrid } from '../components/ProductGrid';
import { SectionHeader } from '../components/SectionHeader';
import type { FavoritesApi, ViewItemHandler } from '../types/ui';

interface MenuSectionProps {
  category: MenuCategoryGroup;
  favorites: FavoritesApi;
  onView: ViewItemHandler;
  query?: string;
}

/** One category: heading plus its product grid. `id` anchors category scroll. */
export function MenuSection({ category, favorites, onView, query = '' }: MenuSectionProps) {
  return (
    <section
      className="scroll-mt-[calc(var(--navbar-h-sm)+16px)] nav:scroll-mt-[calc(var(--navbar-h)+16px)]"
      id={`category-${category.id}`}
      aria-labelledby={`heading-${category.id}`}
    >
      <SectionHeader id={`heading-${category.id}`} title={category.name} count={category.items.length} />
      <ProductGrid items={category.items} favorites={favorites} onView={onView} query={query} />
    </section>
  );
}
