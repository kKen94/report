import { IsISO8601, IsInt, IsPositive } from 'class-validator';

/** When to leave for an appointment, to be there on time by car. */
export class DepartureDto {
  /** When to leave. */
  @IsISO8601()
  at!: string;

  /** How long it takes with the traffic of that hour, in minutes. */
  @IsInt()
  @IsPositive()
  minutes!: number;
}
