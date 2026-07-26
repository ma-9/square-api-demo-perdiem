import { Controller, Get, Query, Res } from '@nestjs/common';
import type { Response } from 'express';
import {
  countMenuItems,
  searchMenu,
  type CatalogResponse,
  type CategoriesResponse,
} from '@perdiem/shared';
import { X_CACHE_HEADER } from '../common/constants';
import { CatalogService } from './catalog.service';
import { CatalogQueryDto } from './dto/catalog-query.dto';
import { LocationQueryDto } from './dto/location-query.dto';

@Controller('api/catalog')
export class CatalogController {
  constructor(private readonly catalog: CatalogService) {}

  @Get()
  async menu(
    @Query() query: CatalogQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<CatalogResponse> {
    const { value: menu, cached } = await this.catalog.getMenu(query.location_id);
    // The full menu is cached; `q` only narrows what we return from it, so
    // search re-uses the cache instead of calling Square again.
    const categories = query.q ? searchMenu(menu, query.q) : menu;

    res.setHeader(X_CACHE_HEADER, cached ? 'HIT' : 'MISS');
    return { location_id: query.location_id, categories, item_count: countMenuItems(categories) };
  }

  @Get('categories')
  async categories(
    @Query() query: LocationQueryDto,
    @Res({ passthrough: true }) res: Response,
  ): Promise<CategoriesResponse> {
    const { categories, cached } = await this.catalog.getCategories(query.location_id);

    res.setHeader(X_CACHE_HEADER, cached ? 'HIT' : 'MISS');
    return { location_id: query.location_id, categories };
  }
}
