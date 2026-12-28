import type { CONSTANTS } from '@constants';

/** Where menu, the app of the recipes, is. */
export interface MenuSettings {
  /** The address the api asks, without a slash at the end. */
  address: string;
  /** The address a browser opens it at, which can be another one. */
  pages: string;
}

/** What there is to eat and to buy, as menu says. */
export interface Kitchen {
  /** menu, as a browser opens it. */
  address: string;
  /** When it last answered; `null` when it has not since the api started. */
  readAt: Date | null;
  /** The first of the seven days it told of, as `YYYY-MM-DD`. */
  from: string | null;
  /** The ones of them with something planned. */
  days: MealDay[];
  /** What is left of the shopping list, in its order. */
  shopping: ShoppingItem[];
}

/** A day with something planned. */
export interface MealDay {
  /** As `YYYY-MM-DD`. */
  day: string;
  /** `null` when nothing is planned for it. */
  lunch: Meal | null;
  dinner: Meal | null;
}

/** What is planned for a lunch, or for a dinner. */
export interface Meal {
  servings: number;
  /** The main one first. */
  dishes: Dish[];
}

/** A dish: a recipe of menu. */
interface Dish {
  id: string;
  title: string;
  /** How long it takes. */
  minutes: number;
}

/** Something to buy, or to look for at home first. */
export interface ShoppingItem {
  name: string;
  /** The name of more than one, for a thing that is counted: `Uova` for `Uovo`. */
  namePlural: string | null;
  /** How many are needed, at the most; `null` when it is weighed, or nobody wrote how much. */
  pieces: number | null;
  aisle: (typeof CONSTANTS.KITCHEN.AISLES)[number];
  status: (typeof CONSTANTS.KITCHEN.STATUSES)[number];
  /** The recipe it is for; `null` when somebody wrote it by itself. */
  recipeId: string | null;
}
