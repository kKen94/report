import { Type } from 'class-transformer';
import { Matches, ValidateNested } from 'class-validator';
import { AppointmentDto } from './appointment.dto.ts';

/** A day with something in it. */
export class AgendaDayDto {
  /** The day, as `YYYY-MM-DD`. */
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  day!: string;

  /** The ones that take the whole day, then the others as they start. One of many days is in each of them. */
  @ValidateNested({ each: true })
  @Type(() => AppointmentDto)
  appointments!: AppointmentDto[];
}
