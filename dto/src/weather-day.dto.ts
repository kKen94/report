import { IsISO8601, IsIn, IsInt, IsOptional, Matches } from 'class-validator';
import { REPORT_VALUES } from './constants.ts';

/** A day of weather, from midnight to midnight there. */
export class WeatherDayDto {
  /** The day, as `YYYY-MM-DD`. */
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  day!: string;

  /** The midnight it begins at. */
  @IsISO8601()
  from!: string;

  /** What the sky does between morning and evening, in one word. */
  @IsIn(REPORT_VALUES.CONDITIONS)
  condition!: (typeof REPORT_VALUES.CONDITIONS)[number];

  @IsOptional()
  @IsInt()
  low?: number;

  @IsOptional()
  @IsInt()
  high?: number;

  /** `sun` when the sun rises and sets; near the poles it can be `always` up, or `never`. */
  @IsIn(REPORT_VALUES.DAYLIGHTS)
  daylight!: (typeof REPORT_VALUES.DAYLIGHTS)[number];

  /** When the sun rises; only with a `daylight` of `sun`, like the sunset. */
  @IsOptional()
  @IsISO8601()
  sunrise?: string;

  @IsOptional()
  @IsISO8601()
  sunset?: string;
}
