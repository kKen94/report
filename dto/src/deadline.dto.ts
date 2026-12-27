import { IsBoolean, IsInt, IsOptional, IsString, Matches } from 'class-validator';

/** Something to do by a day. */
export class DeadlineDto {
  @IsInt()
  id!: number;

  /** What to do: `Pagare il bollo dell’auto`. */
  @IsString()
  title!: string;

  /** The last day to do it, as `YYYY-MM-DD`. */
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  day!: string;

  /** What helps to do it: a place, an amount, what to bring. */
  @IsOptional()
  @IsString()
  note?: string;

  @IsBoolean()
  done!: boolean;
}
