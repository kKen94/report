import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Matches, ValidateNested } from 'class-validator';
import { PlaceDto } from './place.dto.ts';
import { StayDto } from './stay.dto.ts';
import { WeatherDto } from './weather.dto.ts';

/** A trip that is not over. */
export class TripDto {
  @IsInt()
  id!: number;

  /** What the person calls it. */
  @IsString()
  name!: string;

  /** The place they arrive at: its hour, its light and its weather are the ones of the trip. */
  @ValidateNested()
  @Type(() => PlaceDto)
  place!: PlaceDto;

  /** The day they leave, as `YYYY-MM-DD`. */
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  firstDay!: string;

  /** The day they come back. */
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  lastDay!: string;

  /** What helps to have at hand. */
  @IsOptional()
  @IsString()
  note?: string;

  /** Where they sleep, in the order of the days. */
  @ValidateNested({ each: true })
  @Type(() => StayDto)
  stays!: StayDto[];

  /** The weather there: only of the next trip, and only once it is known. */
  @IsOptional()
  @ValidateNested()
  @Type(() => WeatherDto)
  weather?: WeatherDto;
}
