import { Type } from 'class-transformer';
import { IsInt, Min, ValidateNested } from 'class-validator';
import { DishDto } from './dish.dto.ts';

/** What is planned for a lunch, or for a dinner. */
export class MealDto {
  /** For how many people it is. */
  @IsInt()
  @Min(1)
  servings!: number;

  /** The main one first. */
  @ValidateNested({ each: true })
  @Type(() => DishDto)
  dishes!: DishDto[];
}
