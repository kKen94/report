import { z } from 'zod';
import { CONSTANTS } from '@constants';

/** What menu answers (https://github.com/kKen94/menu), as far as the api reads it. */

/** A lunch or a dinner; menu leaves it out when nothing is planned, and one without dishes is the same. */
const mealAnswerSchema = z
  .object({
    servings: z.int(),
    dishes: z.array(z.object({ id: z.string(), title: z.string(), totalMinutes: z.int() })),
  })
  .transform(({ servings, dishes }) =>
    dishes.length === 0
      ? undefined
      : { servings, dishes: dishes.map(({ id, title, totalMinutes }) => ({ id, title, minutes: totalMinutes })) },
  )
  .optional();

/** Seven days of the plan, also the ones with nothing in them. */
export const planAnswerSchema = z.object({
  days: z.array(z.object({ day: z.iso.date(), lunch: mealAnswerSchema, dinner: mealAnswerSchema })),
});

/** The shopping list. A new aisle, or a new status, must not hide the rest of it. */
export const shoppingAnswerSchema = z.object({
  items: z.array(
    z.object({
      name: z.string(),
      namePlural: z.string().optional(),
      quantity: z.number().optional(),
      quantityMax: z.number().optional(),
      unit: z.string().optional(),
      aisle: z.enum(CONSTANTS.KITCHEN.AISLES).catch(CONSTANTS.KITCHEN.ANY_AISLE),
      status: z.string(),
      recipe: z.object({ id: z.string() }).optional(),
    }),
  ),
});
