import { Module } from '@nestjs/common';
import { CacheModule } from '../cache/cache.module';
import { SquareModule } from '../square/square.module';
import { LocationsController } from './locations.controller';
import { LocationsService } from './locations.service';

@Module({
  imports: [SquareModule, CacheModule],
  controllers: [LocationsController],
  providers: [LocationsService],
})
export class LocationsModule {}
