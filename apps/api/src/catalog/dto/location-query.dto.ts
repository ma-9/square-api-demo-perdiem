import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString } from 'class-validator';
import { LOCATION_ID_REQUIRED } from '../../common/constants';

const trim = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim() : value;

export class LocationQueryDto {
  @Transform(trim)
  @IsString({ message: LOCATION_ID_REQUIRED })
  @IsNotEmpty({ message: LOCATION_ID_REQUIRED })
  location_id!: string;
}
