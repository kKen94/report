import { IsBoolean } from 'class-validator';

/** What `PATCH /api/deadlines/:id` takes: whether it is done, not that it changes, so it can be sent again. */
export class DeadlineDoneDto {
  @IsBoolean()
  done!: boolean;
}
