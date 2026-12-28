import { Type } from 'class-transformer';
import { ValidateNested } from 'class-validator';
import { ParcelDto } from './parcel.dto.ts';

/** The parcels, as they are after a change. */
export class ParcelListDto {
  /** The ones on their way and the ones that arrived today, the nearest first. */
  @ValidateNested({ each: true })
  @Type(() => ParcelDto)
  parcels!: ParcelDto[];
}
