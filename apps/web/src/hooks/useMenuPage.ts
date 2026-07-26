import { useCallback, useMemo, useState } from 'react';
import { countMenuItems, type MenuItem } from '@perdiem/shared';
import { SEARCH_DEBOUNCE_MS } from '../constants/app';
import { useCart } from '../context/CartContext';
import { useActiveCategory } from './useActiveCategory';
import { useCategories } from './useCategories';
import { useDebouncedValue } from './useDebouncedValue';
import { useFavorites } from './useFavorites';
import { useLocations } from './useLocations';
import { useMenu } from './useMenu';
import { useSelectedLocation } from './useSelectedLocation';
import { useTheme } from './useTheme';
import { useWow } from './useWow';

/**
 * Orchestrates all menu-page state and behaviour — theme, locations, the
 * selected location, categories, menu, search, favourites, cart and the details
 * modal — so the page component stays purely compositional.
 */
export function useMenuPage() {
  const { theme, toggle: toggleTheme } = useTheme();
  const locations = useLocations();
  const { selectedId, select } = useSelectedLocation(locations.data);
  const favorites = useFavorites();
  const cart = useCart();

  const [query, setQuery] = useState('');
  const debouncedQuery = useDebouncedValue(query.trim(), SEARCH_DEBOUNCE_MS);

  const categories = useCategories(selectedId);
  const menu = useMenu(selectedId, debouncedQuery);
  const activeCategoryId = useActiveCategory(menu.data ?? []);

  const [activeItem, setActiveItem] = useState<MenuItem | null>(null);

  useWow([selectedId, debouncedQuery, menu.data, activeItem]);

  const selectedLocation = useMemo(
    () => locations.data?.find((location) => location.id === selectedId) ?? null,
    [locations.data, selectedId],
  );

  const selectLocation = useCallback(
    (id: string) => {
      select(id);
      // A leftover query would silently filter the new location's menu, which
      // reads as "this location has nothing".
      setQuery('');
    },
    [select],
  );

  const changeLocation = useCallback(() => {
    const other = locations.data?.find((location) => location.id !== selectedId);
    if (other) selectLocation(other.id);
  }, [locations.data, selectedId, selectLocation]);

  const scrollToCategory = useCallback((categoryId: string) => {
    document.getElementById(`category-${categoryId}`)?.scrollIntoView({ block: 'start' });
  }, []);

  const hasMenu = (categories.data?.length ?? 0) > 0;
  const showChrome = !locations.error && (locations.data?.length ?? 0) > 0;
  const showSidebar = showChrome && hasMenu;
  // Reserve the sidebar slot with a skeleton while the shell loads, so it
  // doesn't pop in (and shift the layout) once categories arrive.
  const shellLoading = locations.loading || (categories.loading && !categories.data);
  const showSidebarSkeleton = !locations.error && !showSidebar && shellLoading;

  return {
    theme,
    toggleTheme,
    locations,
    categories,
    menu,
    selectedLocation,
    selectedId,
    activeCategoryId,
    query,
    debouncedQuery,
    setQuery,
    resultCount: countMenuItems(menu.data ?? []),
    favorites,
    cartCount: cart.count,
    activeItem,
    flags: {
      showChrome,
      showSidebar,
      showSidebarSkeleton,
      hasMenu,
      searching: debouncedQuery.length > 0,
      canChangeLocation: (locations.data?.length ?? 0) > 1,
    },
    actions: {
      selectLocation,
      changeLocation,
      clearSearch: useCallback(() => setQuery(''), []),
      scrollToCategory,
      openItem: setActiveItem,
      closeItem: useCallback(() => setActiveItem(null), []),
    },
  };
}
