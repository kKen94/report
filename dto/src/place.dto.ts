import { IsInt, IsNumber, IsOptional, IsString, IsTimeZone, Max, MaxLength, Min, MinLength } from 'class-validator';

/** A place on the map the report is written for: one that Open-Meteo's search gave, or where the person's device is. */
export class PlaceDto {
  /**
   * Its number in GeoNames, the list the search reads: the same place always has the same one. Where the person's device
   * is has no number there, and has one below zero here.
   */
  @IsInt()
  id!: number;

  @IsString()
  @MinLength(1)
  @MaxLength(200)
  name!: string;

  /** Where it is, to tell it from others of the same name: `Toscana, Italia`. */
  @IsOptional()
  @IsString()
  @MaxLength(200)
  area?: string;

  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude!: number;

  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude!: number;

  /** The name of its time zone, such as `Europe/Rome`: every hour of the report is the one there. */
  @IsTimeZone()
  timeZone!: string;
}
