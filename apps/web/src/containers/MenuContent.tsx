import type { Location, MenuCategoryGroup } from '@perdiem/shared';
import { EmptyState, ErrorState, MenuSkeleton } from '../components/states';
import type { AsyncState } from '../hooks/useAsync';
import type { FavoritesApi, ViewItemHandler } from '../types/ui';
import { MenuSection } from './MenuSection';

interface MenuContentProps {
  locations: AsyncState<Location[]>;
  menu: AsyncState<MenuCategoryGroup[]>;
  selectedLocation: Location | null;
  query: string;
  searching: boolean;
  canChangeLocation: boolean;
  favorites: FavoritesApi;
  onClearSearch: () => void;
  onChangeLocation: () => void;
  onView: ViewItemHandler;
}

/**
 * Resolves which view to show — error, skeleton, empty state, or the menu —
 * from the locations and menu request states.
 */
export function MenuContent({
  locations,
  menu,
  selectedLocation,
  query,
  searching,
  canChangeLocation,
  favorites,
  onClearSearch,
  onChangeLocation,
  onView,
}: MenuContentProps) {
  if (locations.error) return <ErrorState message={locations.error} onRetry={locations.retry} />;
  if (locations.loading) return <MenuSkeleton />;

  if ((locations.data?.length ?? 0) === 0) {
    return (
      <EmptyState
        emoji="📍"
        title="No locations available"
        message="There are no active locations to show right now."
      />
    );
  }

  if (menu.error) return <ErrorState message={menu.error} onRetry={menu.retry} />;
  // Skeleton only on first load; a search refetch keeps the previous results.
  if (menu.loading && !menu.data) return <MenuSkeleton />;

  const groups = menu.data ?? [];

  if (groups.length === 0) {
    if (searching) {
      return (
        <EmptyState
          emoji="🔍"
          title="No matches"
          message={`Nothing on the menu matches “${query}”.`}
          action={{ label: 'Clear search', onClick: onClearSearch }}
        />
      );
    }

    return (
      <EmptyState
        emoji="🧺"
        title="This location is empty"
        message={
          selectedLocation
            ? `${selectedLocation.name} doesn’t have any menu items yet. Try another location to see the full menu.`
            : 'No items found for this location yet.'
        }
        action={canChangeLocation ? { label: 'Change location', onClick: onChangeLocation } : undefined}
      />
    );
  }

  return (
    <div className="flex flex-col gap-12">
      {groups.map((category) => (
        <MenuSection
          key={category.id}
          category={category}
          favorites={favorites}
          onView={onView}
          query={query}
        />
      ))}
    </div>
  );
}
