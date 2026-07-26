import { CategorySidebar } from '../components/CategorySidebar';
import { CategorySidebarSkeleton } from '../components/CategorySidebarSkeleton';
import { Footer } from '../components/Footer';
import { HeroBanner } from '../components/HeroBanner';
import { Navbar } from '../components/Navbar';
import { ProductDetailsModal } from '../components/ProductDetailsModal';
import { BRAND } from '../constants/app';
import { MenuContent } from '../containers/MenuContent';
import { useMenuPage } from '../hooks/useMenuPage';

export function MenuPage() {
  const page = useMenuPage();
  const { flags, actions } = page;

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        brand={BRAND}
        theme={page.theme}
        onToggleTheme={page.toggleTheme}
        cartCount={page.cartCount}
        showSearch={flags.showChrome && flags.hasMenu}
        query={page.query}
        onQueryChange={page.setQuery}
        resultCount={page.resultCount}
        showLocation={flags.showChrome}
        locations={page.locations.data ?? []}
        selectedId={page.selectedId}
        onSelectLocation={actions.selectLocation}
        locationsLoading={page.locations.loading}
      />

      <div
        className={`mx-auto w-full max-w-shell flex-1 p-4 ${
          flags.showSidebar || flags.showSidebarSkeleton
            ? 'desk:grid desk:grid-cols-[var(--sidebar-w)_minmax(0,1fr)] desk:items-start desk:gap-6 desk:p-6'
            : ''
        }`}
      >
        {flags.showSidebar && (
          <CategorySidebar
            categories={page.categories.data ?? []}
            activeId={page.activeCategoryId}
            onSelect={actions.scrollToCategory}
          />
        )}
        {flags.showSidebarSkeleton && <CategorySidebarSkeleton />}

        <main className="min-w-0">
          {!page.locations.error && <HeroBanner location={page.selectedLocation} />}

          <p className="sr-only" role="status" aria-live="polite">
            {page.locations.loading || page.menu.loading ? 'Loading menu' : ''}
          </p>

          <MenuContent
            locations={page.locations}
            menu={page.menu}
            selectedLocation={page.selectedLocation}
            query={page.debouncedQuery}
            searching={flags.searching}
            canChangeLocation={flags.canChangeLocation}
            favorites={page.favorites}
            onClearSearch={actions.clearSearch}
            onChangeLocation={actions.changeLocation}
            onView={actions.openItem}
          />
        </main>
      </div>

      <Footer brand={BRAND} location={page.selectedLocation} />

      {page.activeItem && (
        <ProductDetailsModal
          item={page.activeItem}
          isFavorite={page.favorites.isFavorite(page.activeItem.id)}
          onToggleFavorite={page.favorites.toggle}
          onClose={actions.closeItem}
        />
      )}
    </div>
  );
}
