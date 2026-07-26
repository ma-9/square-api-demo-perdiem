import { Injectable, Logger } from '@nestjs/common';
import { CATALOG_MAX_PAGES, CATALOG_PAGE_LIMIT } from '../common/constants';
import { SquareClient } from './clients/square.client';
import type { SquareCatalogObject, SquareLocation } from './interfaces/square.interfaces';

/**
 * Square access at the domain level: locations and the *fully drained* catalog.
 * Cursor pagination is handled entirely here — callers never see a cursor.
 */
@Injectable()
export class SquareService {
  private readonly logger = new Logger(SquareService.name);

  constructor(private readonly client: SquareClient) {}

  async listLocations(): Promise<SquareLocation[]> {
    const response = await this.client.listLocations();
    return response.locations ?? [];
  }

  /**
   * Drains every page of `SearchCatalogObjects`, accumulating objects and their
   * related objects. A partial menu is worse than a slow one, so pagination is
   * transparent; a `MAX_PAGES` ceiling guards against a non-advancing cursor.
   */
  async fetchAllCatalogObjects(): Promise<{
    objects: SquareCatalogObject[];
    related: SquareCatalogObject[];
  }> {
    const objects: SquareCatalogObject[] = [];
    const related: SquareCatalogObject[] = [];

    let cursor: string | undefined;
    let page = 0;

    do {
      const response = await this.client.searchCatalogObjects({
        object_types: ['ITEM'],
        include_related_objects: true,
        limit: CATALOG_PAGE_LIMIT,
        ...(cursor ? { cursor } : {}),
      });

      objects.push(...(response.objects ?? []));
      related.push(...(response.related_objects ?? []));

      cursor = response.cursor;
      page += 1;

      if (cursor && page >= CATALOG_MAX_PAGES) {
        this.logger.error(
          `Catalog pagination hit the ${CATALOG_MAX_PAGES}-page ceiling; returning a partial catalog`,
        );
        break;
      }
    } while (cursor);

    this.logger.debug(`Fetched catalog: ${page} page(s), ${objects.length} items`);

    return { objects, related };
  }
}
