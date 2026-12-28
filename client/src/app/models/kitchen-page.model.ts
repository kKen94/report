import type { Sentence } from './report.model';
import type { RowSection } from './rows.model';

/** The page of the kitchen at the minute it is, ready to be drawn: what there is to eat, and what to buy. */
export interface KitchenPage {
  words: Sentence;
  /** How long the dinner takes, for how many it is and what goes with it; nothing when none is planned. */
  fact: { title: string; text: string } | undefined;
  /** Whether there is something on the plate: a dinner is planned. */
  hasDinner: boolean;
  /** What to buy, by the part of the shop it is in; nothing when menu has not answered for a week. */
  shopping: RowSection | undefined;
  /**
   * What there is to eat besides the dinner of the evening, and what to say when that is nothing; nothing at all when
   * menu has not answered for a week.
   */
  meals: (RowSection & { empty: string }) | undefined;
  /** When menu answered. */
  updated: string | undefined;
  /** The pages of menu, and the one of the recipe of tonight; nothing when it is not connected. */
  links: { home: string; shopping: string; week: string; recipe: string | undefined } | undefined;
}

/** The tile of the kitchen, on the page of the day. */
export type KitchenTile = { line: string } & Pick<KitchenPage, 'hasDinner'>;
