import { Type } from 'class-transformer';
import { IsBoolean, IsISO8601, IsOptional, IsString, ValidateNested } from 'class-validator';
import { DepartureDto } from './departure.dto.ts';

/** An appointment, as one of its days shows it. */
export class AppointmentDto {
  /** Its own among the appointments of the report: each time of a repeated one has another. */
  @IsString()
  id!: string;

  @IsString()
  title!: string;

  /** Where it is, as the calendar says it. */
  @IsOptional()
  @IsString()
  where?: string;

  /** Whether it takes the whole day, with no hours. */
  @IsBoolean()
  allDay!: boolean;

  /** When it starts, which can be on a day before; none when it takes the whole day. */
  @IsOptional()
  @IsISO8601()
  start?: string;

  /** When it ends, which can be on a day after; none when it takes the whole day. */
  @IsOptional()
  @IsISO8601()
  end?: string;

  /** When to leave for it, from where one is before; none when nobody knows, or it is too early to say. */
  @IsOptional()
  @ValidateNested()
  @Type(() => DepartureDto)
  departure?: DepartureDto;
}
