import { Module } from '@nestjs/common';
import { SquareClient } from './clients/square.client';
import { SquareService } from './square.service';

@Module({
  providers: [SquareClient, SquareService],
  exports: [SquareService],
})
export class SquareModule {}
