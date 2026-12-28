import { IsBoolean } from 'class-validator';

/** What `PATCH /api/parcels/:id` takes: whether it has arrived, not that it changes, so it can be sent again. */
export class ParcelArrivedDto {
  @IsBoolean()
  arrived!: boolean;
}
