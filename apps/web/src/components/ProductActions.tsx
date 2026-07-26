import type { MenuItem } from '@perdiem/shared';
import type { FavoriteControls } from '../types/ui';
import { FavoriteButton } from './FavoriteButton';

interface ProductActionsProps extends FavoriteControls {
  item: MenuItem;
}

/** Favourite toggle overlaid on the product image, revealed on hover/focus. */
export function ProductActions({ item, isFavorite, onToggleFavorite }: ProductActionsProps) {
  return (
    <div className="absolute right-3 top-3 flex -translate-y-1.5 flex-col gap-2 opacity-0 transition-[opacity,transform] duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 [@media(hover:none)]:translate-y-0 [@media(hover:none)]:opacity-100">
      <FavoriteButton itemName={item.name} isFavorite={isFavorite} onToggle={() => onToggleFavorite(item.id)} />
    </div>
  );
}
