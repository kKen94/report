import { Type } from 'class-transformer';
import { ValidateNested } from 'class-validator';
import { DeadlineDto } from './deadline.dto.ts';

/** The deadlines, as they are after a change. */
export class DeadlineListDto {
  /** The ones still to do and the ones done today, the nearest first. */
  @ValidateNested({ each: true })
  @Type(() => DeadlineDto)
  deadlines!: DeadlineDto[];
}
