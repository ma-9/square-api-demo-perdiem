import type { MenuItem } from '@perdiem/shared';

/** Favourite state + toggle for a single item, shared by the card and modal. */
export interface FavoriteControls {
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
}

/** The favourites store, passed to lists that render many items. */
export interface FavoritesApi {
  isFavorite: (id: string) => boolean;
  toggle: (id: string) => void;
}

/** Opens the product details modal for an item. */
export type ViewItemHandler = (item: MenuItem) => void;

/** Optional call-to-action rendered by an empty state. */
export interface StateAction {
  label: string;
  onClick: () => void;
}
