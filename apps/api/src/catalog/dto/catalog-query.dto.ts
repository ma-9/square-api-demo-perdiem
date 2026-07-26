import { Transform } from 'class-transformer';
import { IsOptional, IsString } from 'class-validator';
import { LocationQueryDto } from './location-query.dto';

export class CatalogQueryDto extends LocationQueryDto {
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsOptional()
  @IsString()
  q?: string;
}
