import { Type } from 'class-transformer';
import { IsISO8601, IsOptional, IsString, ValidateNested } from 'class-validator';
import { MealDayDto } from './meal-day.dto.ts';
import { ShoppingItemDto } from './shopping-item.dto.ts';

/** What there is to eat and to buy, as menu, the app of the recipes, says. */
export class KitchenDto {
  /** menu, as a browser opens it, without a slash at the end: its pages are linked from here. */
  @IsString()
  address!: string;

  /** When it last answered: the list is as it was then. None until it has. */
  @IsOptional()
  @IsISO8601()
  readAt?: string;

  /** The first of the seven days it told of, as `YYYY-MM-DD`: of the others nobody knows. None until it has answered. */
  @IsOptional()
  @IsISO8601({ strict: true })
  from?: string;

  /** The ones of them with something planned, in order. */
  @ValidateNested({ each: true })
  @Type(() => MealDayDto)
  days!: MealDayDto[];

  /** What is left of the shopping list, in the order it was written. */
  @ValidateNested({ each: true })
  @Type(() => ShoppingItemDto)
  shopping!: ShoppingItemDto[];
}
