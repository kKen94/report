import { IsBoolean } from 'class-validator';

/** What `PATCH /api/stories/:id` takes: whether it is saved, not that it changes, so it can be sent again. */
export class StorySavedDto {
  @IsBoolean()
  saved!: boolean;
}
