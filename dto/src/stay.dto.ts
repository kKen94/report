import { IsOptional, IsString, Matches } from 'class-validator';

/** A place to sleep, on a trip. */
export class StayDto {
  /** The hotel or the house. */
  @IsString()
  name!: string;

  /** Its address, or what helps to find it. */
  @IsOptional()
  @IsString()
  where?: string;

  /** The day it begins, as `YYYY-MM-DD`. */
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  from!: string;

  /** The day it ends: the last night is the one before. */
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  to!: string;

  /** The last day to cancel it without paying. */
  @IsOptional()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  cancelBy?: string;

  /** What helps to have at hand there. */
  @IsOptional()
  @IsString()
  note?: string;
}
