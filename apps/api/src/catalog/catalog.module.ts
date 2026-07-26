import { Module } from '@nestjs/common';
import { CacheModule } from '../cache/cache.module';
import { SquareModule } from '../square/square.module';
import { CatalogController } from './catalog.controller';
import { CatalogService } from './catalog.service';

@Module({
  imports: [SquareModule, CacheModule],
  controllers: [CatalogController],
  providers: [CatalogService],
})
export class CatalogModule {}
