import { Controller, Get, Res } from '@nestjs/common';
import type { Response } from 'express';
import type { LocationsResponse } from '@perdiem/shared';
import { X_CACHE_HEADER } from '../common/constants';
import { LocationsService } from './locations.service';

@Controller('api/locations')
export class LocationsController {
  constructor(private readonly locations: LocationsService) {}

  @Get()
  async list(@Res({ passthrough: true }) res: Response): Promise<LocationsResponse> {
    const { value, cached } = await this.locations.getActiveLocations();
    res.setHeader(X_CACHE_HEADER, cached ? 'HIT' : 'MISS');
    return { locations: value };
  }
}
