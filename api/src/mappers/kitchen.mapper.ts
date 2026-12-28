import { KitchenDto, MealDayDto, ShoppingItemDto } from 'dto';
import type { Kitchen } from '@models';
import { toMealDto } from './meal.mapper.ts';

/**
 * @param kitchen - what there is to eat and to buy, from KitchenService.
 * @returns the dto the client reads, without what nobody knows or has planned.
 */
export function toKitchenDto({ address, readAt, from, days, shopping }: Kitchen): KitchenDto {
  return Object.assign(new KitchenDto(), {
    address,
    readAt: readAt?.toISOString(),
    from: from ?? undefined,
    days: days.map(({ day, lunch, dinner }) =>
      Object.assign(new MealDayDto(), {
        day,
        lunch: lunch === null ? undefined : toMealDto(lunch),
        dinner: dinner === null ? undefined : toMealDto(dinner),
      } satisfies MealDayDto),
    ),
    shopping: shopping.map(({ name, namePlural, pieces, aisle, status, recipeId }) =>
      Object.assign(new ShoppingItemDto(), {
        name,
        namePlural: namePlural ?? undefined,
        pieces: pieces ?? undefined,
        aisle,
        status,
        recipeId: recipeId ?? undefined,
      } satisfies ShoppingItemDto),
    ),
  } satisfies KitchenDto);
}
