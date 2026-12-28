import { IsIn, IsOptional, IsString } from 'class-validator';
import { REPORT_VALUES } from './constants.ts';

/** A line of the shopping list that nobody has taken yet. The same thing can be there twice, for two recipes. */
export class ShoppingItemDto {
  @IsString()
  name!: string;

  /** Where in the shop it is. */
  @IsIn(REPORT_VALUES.AISLES)
  aisle!: (typeof REPORT_VALUES.AISLES)[number];

  /** `to_check` for what is usually at home: somebody has to look before it is bought. */
  @IsIn(REPORT_VALUES.SHOPPING_STATUSES)
  status!: (typeof REPORT_VALUES.SHOPPING_STATUSES)[number];

  /** The recipe it is for, by its id; none for something written by itself. */
  @IsOptional()
  @IsString()
  recipeId?: string;
}
