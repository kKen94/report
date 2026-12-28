import { IsISO8601, IsIn, IsOptional, IsString } from 'class-validator';
import { REPORT_VALUES } from './constants.ts';

/** Something at home that is watched. */
export class WatchedServiceDto {
  @IsString()
  name!: string;

  /**
   * Whether it answers; `maintenance` when somebody has said that it is being worked on, `unwatched` when nobody has
   * looked at it for a while, so nobody knows.
   */
  @IsIn(REPORT_VALUES.SERVICE_STATES)
  state!: (typeof REPORT_VALUES.SERVICE_STATES)[number];

  /** When it stopped; only of one that is down, and only when somebody saw it. */
  @IsOptional()
  @IsISO8601()
  since?: string;
}
