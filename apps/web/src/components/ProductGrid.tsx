import type { MenuItem } from '@perdiem/shared';
import type { FavoritesApi, ViewItemHandler } from '../types/ui';
import { ProductCard } from './ProductCard';

interface ProductGridProps {
  items: MenuItem[];
  favorites: FavoritesApi;
  onView: ViewItemHandler;
  query?: string;
}

export function ProductGrid({ items, favorites, onView, query = '' }: ProductGridProps) {
  return (
    <div className="grid grid-cols-1 gap-4 grid2:grid-cols-2">
      {items.map((item, index) => (
        <ProductCard
          key={item.id}
          item={item}
          index={index}
          query={query}
          isFavorite={favorites.isFavorite(item.id)}
          onToggleFavorite={favorites.toggle}
          onView={onView}
        />
      ))}
    </div>
  );
}
