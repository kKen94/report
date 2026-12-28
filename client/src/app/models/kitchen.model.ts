/** What there is to eat and to buy, as menu, the app of the recipes, says. */
export interface Kitchen {
  /** menu, as a browser opens it. */
  address: string;
  /** When it last answered: the list is as it was then. Nothing until it has. */
  readAt: number | undefined;
  /** The first of the seven days it told of, as `YYYY-MM-DD`. */
  from: string | undefined;
  /** The ones of them with something planned, in order. */
  days: readonly MealDay[];
  /** What is left of the shopping list. */
  shopping: readonly ShoppingItem[];
}

/** A day with something planned. */
export interface MealDay {
  /** As `YYYY-MM-DD`. */
  day: string;
  lunch?: Meal | undefined;
  dinner?: Meal | undefined;
}

/** What is planned for a lunch, or for a dinner. */
export interface Meal {
  /** For how many people it is. */
  servings: number;
  /** The main one first. */
  dishes: readonly Dish[];
}

/** A recipe of menu, and the minutes it takes. */
interface Dish {
  id: string;
  title: string;
  minutes: number;
}

/** Something nobody has taken yet; `to_check` is for what is usually at home. */
export interface ShoppingItem {
  name: string;
  /** The name of more than one, for a thing that is counted: `Uova` for `Uovo`. */
  namePlural?: string | undefined;
  /** How many are needed, at the most; nothing when it is weighed, or nobody wrote how much. */
  pieces?: number | undefined;
  /** Where in the shop it is. */
  aisle: 'produce' | 'dairy_and_eggs' | 'shelf' | 'meat_and_fish' | 'asian_shop' | 'at_home' | 'not_bought';
  status: 'to_check' | 'to_buy';
  /** The recipe it is for; nothing when somebody wrote it by itself. */
  recipeId?: string | undefined;
}
