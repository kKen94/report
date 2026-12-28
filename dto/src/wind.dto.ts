import { IsISO8601 } from 'class-validator';

/** A stretch of hours in which the wind is strong. How strong it gets is in the hours. */
export class WindDto {
  /** When it begins. */
  @IsISO8601()
  from!: string;

  /** When it drops. */
  @IsISO8601()
  to!: string;
}
