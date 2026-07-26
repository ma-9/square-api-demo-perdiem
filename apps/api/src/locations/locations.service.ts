import { Injectable } from '@nestjs/common';
import type { Location } from '@perdiem/shared';
import { CacheService } from '../cache/cache.service';
import { CACHE_KEYS } from '../common/constants';
import { mapActiveLocations } from '../square/mappers/location.mapper';
import { SquareService } from '../square/square.service';

@Injectable()
export class LocationsService {
  constructor(
    private readonly square: SquareService,
    private readonly cache: CacheService,
  ) {}

  getActiveLocations(): Promise<{ value: Location[]; cached: boolean }> {
    return this.cache.getOrSet<Location[]>(CACHE_KEYS.locations, async () =>
      mapActiveLocations(await this.square.listLocations()),
    );
  }
}
