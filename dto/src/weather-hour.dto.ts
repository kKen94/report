import { IsISO8601, IsIn, IsInt, IsNumber, IsOptional } from 'class-validator';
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

  /** How it feels at the same moment, in degrees Celsius, with the wind, the damp and the sun in it. */
  @IsOptional()
  @IsInt()
  feels?: number;

  /** How likely it is that something falls during the hour, in hundredths. */
  @IsOptional()
  @IsInt()
  chance?: number;

  /** How much falls during the hour, in millimetres, to the tenth; the snow counts as the water it is made of. */
  @IsOptional()
  @IsNumber()
  rain?: number;

  /** How high a layer the snow of the hour makes, in centimetres, to the tenth. */
  @IsOptional()
  @IsNumber()
  snow?: number;

  /** How fast the wind blows as the hour begins, in kilometres an hour. */
  @IsOptional()
  @IsInt()
  wind?: number;

  /** Where it blows from, in degrees from the north, clockwise: 90 is the east. */
  @IsOptional()
  @IsInt()
  windFrom?: number;

  /** The strongest gust of wind during the hour, in kilometres an hour. */
  @IsOptional()
  @IsInt()
  gusts?: number;

  /** How damp the air is as the hour begins, in hundredths. */
  @IsOptional()
  @IsInt()
  humidity?: number;

  /** How strong the sun is during the hour, on the scale of the UV index: from 3 up one needs a sunscreen. */
  @IsOptional()
  @IsInt()
  uv?: number;
}
