import { Injectable } from '@nestjs/common';
import type { CategorySummary, MenuCategoryGroup } from '@perdiem/shared';
import { CacheService } from '../cache/cache.service';
import { catalogCacheKey } from '../common/constants';
import { buildMenu } from '../square/mappers/catalog.mapper';
import { SquareService } from '../square/square.service';

/**
 * Both catalog endpoints are served from one cached, normalized menu per
 * location: categories are derived from the same cached value as the full menu,
 * so the navigation never costs a second Square round trip and the two
 * responses can't disagree about what's on the menu.
 */
@Injectable()
export class CatalogService {
  constructor(
    private readonly square: SquareService,
    private readonly cache: CacheService,
  ) {}

  getMenu(locationId: string): Promise<{ value: MenuCategoryGroup[]; cached: boolean }> {
    return this.cache.getOrSet<MenuCategoryGroup[]>(catalogCacheKey(locationId), async () => {
      const { objects, related } = await this.square.fetchAllCatalogObjects();
      return buildMenu(objects, related, locationId);
    });
  }

  async getCategories(locationId: string): Promise<{ categories: CategorySummary[]; cached: boolean }> {
    const { value: menu, cached } = await this.getMenu(locationId);
    return {
      cached,
      categories: menu.map((group) => ({
        id: group.id,
        name: group.name,
        item_count: group.items.length,
      })),
    };
  }
}
