import { IsISO8601, IsOptional, IsString } from 'class-validator';

/** A calendar the appointments come from. */
export class CalendarDto {
  /** Its name, as it gives it; none until it has answered once. */
  @IsOptional()
  @IsString()
  name?: string;

  /** When it last answered: its appointments are the ones it had then. None until it has. */
  @IsOptional()
  @IsISO8601()
  readAt?: string;
}
