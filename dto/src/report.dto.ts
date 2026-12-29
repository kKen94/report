import { Type } from 'class-transformer';
import { IsBoolean, IsISO8601, IsOptional, IsString, ValidateNested } from 'class-validator';
import { AgendaDayDto } from './agenda-day.dto.ts';
import { CalendarDto } from './calendar.dto.ts';
import { DeadlineDto } from './deadline.dto.ts';
import { HouseDto } from './house.dto.ts';
import { NewsDto } from './news.dto.ts';
import { ParcelDto } from './parcel.dto.ts';
import { PlaceDto } from './place.dto.ts';
import { TripDto } from './trip.dto.ts';
import { WeatherDto } from './weather.dto.ts';

/** The report of the day, whole: every page is drawn from it, so the last one is enough where there is no network. */
export class ReportDto {
  /** When it was written. */
  @IsISO8601()
  writtenAt!: string;

  /** Where the person is; none until they say so. */
  @IsOptional()
  @ValidateNested()
  @Type(() => PlaceDto)
  place?: PlaceDto;

  /** The places they were in before, the last one first. */
  @ValidateNested({ each: true })
  @Type(() => PlaceDto)
  recentPlaces!: PlaceDto[];

  /** The weather there; none until it is known. */
  @IsOptional()
  @ValidateNested()
  @Type(() => WeatherDto)
  weather?: WeatherDto;

  /** The calendars that are read; empty when none is connected. */
  @ValidateNested({ each: true })
  @Type(() => CalendarDto)
  calendars!: CalendarDto[];

  /** Today and the days after it that have something, each from midnight to midnight there. */
  @ValidateNested({ each: true })
  @Type(() => AgendaDayDto)
  days!: AgendaDayDto[];

  /** The ones still to do and the ones done today, the nearest first. */
  @ValidateNested({ each: true })
  @Type(() => DeadlineDto)
  deadlines!: DeadlineDto[];

  /** The parcels on their way and the ones that arrived today, the nearest first. */
  @ValidateNested({ each: true })
  @Type(() => ParcelDto)
  parcels!: ParcelDto[];

  /** The trips that are not over, the nearest first. */
  @ValidateNested({ each: true })
  @Type(() => TripDto)
  trips!: TripDto[];

  /** The services at home; none when no status page is connected. */
  @IsOptional()
  @ValidateNested()
  @Type(() => HouseDto)
  house?: HouseDto;

  /** The news of the day; none when there are no sites to read. */
  @IsOptional()
  @ValidateNested()
  @Type(() => NewsDto)
  news?: NewsDto;

  /** The stories the person has saved, by their ids, the last one saved first: `GET /api/stories/saved` has them. */
  @IsString({ each: true })
  savedStories!: string[];

  /** Whether an assistant is connected: without one, what only an assistant writes waits for it. */
  @IsBoolean()
  assistant!: boolean;
}
