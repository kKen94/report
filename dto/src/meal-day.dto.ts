import { Type } from 'class-transformer';
import { IsISO8601, IsOptional, ValidateNested } from 'class-validator';
import { MealDto } from './meal.dto.ts';

/** A day with something planned to eat. A meal with nothing planned is left out. */
export class MealDayDto {
  /** As `YYYY-MM-DD`. */
  @IsISO8601({ strict: true })
  day!: string;

  @IsOptional()
  @ValidateNested()
  @Type(() => MealDto)
  lunch?: MealDto;

  @IsOptional()
  @ValidateNested()
  @Type(() => MealDto)
  dinner?: MealDto;
}
