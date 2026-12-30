import { Type } from 'class-transformer';
import { IsISO8601, IsInt, IsOptional, ValidateNested } from 'class-validator';
import { HeadlineDto } from './headline.dto.ts';
import { WeatherDayDto } from './weather-day.dto.ts';
import { WeatherHourDto } from './weather-hour.dto.ts';
import { WindDto } from './wind.dto.ts';

/** The weather of the place, as Open-Meteo last forecast it, and as the weather stations around have put it right. */
export class WeatherDto {
  /** When Open-Meteo gave it: it can be older than the report, when it does not answer. */
  @IsISO8601()
  readAt!: string;

  /** How many weather stations around have put its temperatures right; none when none has. */
  @IsOptional()
  @IsInt()
  stations?: number;

  /** The hours of all its days, from the midnight today began at. */
  @ValidateNested({ each: true })
  @Type(() => WeatherHourDto)
  hours!: WeatherHourDto[];

  /** Today and the days after it. */
  @ValidateNested({ each: true })
  @Type(() => WeatherDayDto)
  days!: WeatherDayDto[];

  /** When the wind is strong, from the same midnight to the last of the days; empty when it never is. */
  @ValidateNested({ each: true })
  @Type(() => WindDto)
  winds!: WindDto[];

  /** The sentences of today and of the two days after, in order. */
  @ValidateNested({ each: true })
  @Type(() => HeadlineDto)
  headlines!: HeadlineDto[];
}
