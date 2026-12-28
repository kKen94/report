import { DishDto, MealDto } from 'dto';
import type { Meal } from '@models';

/**
 * @param meal - a lunch or a dinner, from KitchenService.
 * @returns the dto the client reads.
 */
export function toMealDto({ servings, dishes }: Meal): MealDto {
  return Object.assign(new MealDto(), {
    servings,
    dishes: dishes.map(({ id, title, minutes }) =>
      Object.assign(new DishDto(), { id, title, minutes } satisfies DishDto),
    ),
  } satisfies MealDto);
}
