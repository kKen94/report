import type { KitchenAnswer } from '@models';
import { KITCHEN } from '../mocks/kitchen.mock';

/** A line of the shopping list of the samples: its name, how it is, and the recipe it is for. */
type SampleItem = readonly [string, KitchenAnswer['shopping'][number]['status'], string?];

/**
 * Makes what menu says, with a dinner of gnocchi on that Monday.
 *
 * @param shopping - what is left of the shopping list, all of it on the shelves.
 * @returns what there is to eat and to buy, as the api writes it.
 */
export function kitchenWith(...shopping: SampleItem[]): KitchenAnswer {
  return {
    ...KITCHEN,
    shopping: shopping.map(([name, status, recipeId]) => ({
      name,
      status,
      aisle: 'shelf',
      ...(recipeId && { recipeId }),
    })),
  };
}

/**
 * Makes what menu says of that Monday alone.
 *
 * @param titles - the dishes of the evening, the main one first; none for an evening with nothing planned.
 * @returns what there is to eat, with nothing to buy.
 */
export function dinnerOfDishes(...titles: string[]): KitchenAnswer {
  const dishes = titles.map(title => ({ id: title, title, minutes: 30 }));
  return {
    ...KITCHEN,
    days: titles.length === 0 ? [] : [{ day: '2026-12-28', dinner: { servings: 1, dishes } }],
    shopping: [],
  };
}
