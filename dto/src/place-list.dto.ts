import { Type } from 'class-transformer';
import { ValidateNested } from 'class-validator';
import { PlaceDto } from './place.dto.ts';

/** The places a search finds. */
export class PlaceListDto {
  /** The most likely first; empty when nothing has that name. */
  @ValidateNested({ each: true })
  @Type(() => PlaceDto)
  places!: PlaceDto[];
}
