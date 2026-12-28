import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Matches } from 'class-validator';
import { REPORT_VALUES } from './constants.ts';

/** Something on its way to the person. */
export class ParcelDto {
  @IsInt()
  id!: number;

  /** What is in it: `Scarponi da trekking`. */
  @IsString()
  title!: string;

  /** How far it is: ordered, given to the courier, out for delivery, or waiting where it is picked up. */
  @IsIn(REPORT_VALUES.PARCEL_STEPS)
  step!: (typeof REPORT_VALUES.PARCEL_STEPS)[number];

  /** The day it arrives, as `YYYY-MM-DD`; none until somebody says so, and of one that waits to be picked up. */
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  day?: string;

  /** The hour of that day it arrives after, as `HH:MM`. */
  @IsOptional()
  @Matches(/^\d{2}:\d{2}$/)
  from?: string;

  /** The hour it arrives before. */
  @IsOptional()
  @Matches(/^\d{2}:\d{2}$/)
  to?: string;

  /** Where it is picked up; none of one that comes home. */
  @IsOptional()
  @IsString()
  where?: string;

  /** The last day to pick it up. */
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  keptUntil?: string;

  /** Who brings it. */
  @IsOptional()
  @IsString()
  courier?: string;

  /** Its code, on the site of who brings it. */
  @IsOptional()
  @IsString()
  code?: string;

  /** What helps to get it: the code of a locker. */
  @IsOptional()
  @IsString()
  note?: string;

  @IsBoolean()
  arrived!: boolean;
}
