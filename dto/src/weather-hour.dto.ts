import { IsISO8601, IsIn, IsInt, IsOptional } from 'class-validator';
import { REPORT_VALUES } from './constants.ts';

/** An hour of weather. A value nobody knows is left out: it is never a zero. */
export class WeatherHourDto {
  /** When it begins; it lasts until the next one. */
  @IsISO8601()
  from!: string;

  /** What the sky does during the hour. `shower` is a light rain with the sun behind it, `drizzle` one without. */
  @IsIn(REPORT_VALUES.CONDITIONS)
  condition!: (typeof REPORT_VALUES.CONDITIONS)[number];

  /** In degrees Celsius, as the hour begins; for the hour the report is written in, as it is then. */
  @IsOptional()
  @IsInt()
  temperature?: number;

  /** How likely it is that something falls during the hour, in hundredths. */
  @IsOptional()
  @IsInt()
  chance?: number;

  /** The strongest gust of wind during the hour, in kilometres an hour. */
  @IsOptional()
  @IsInt()
  gusts?: number;
}
