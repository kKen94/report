import { IsString, MaxLength, MinLength } from 'class-validator';

/** The query of `GET /api/places`. */
export class PlaceSearchDto {
  /** The name of the place, or how it begins. */
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  name!: string;
}
