import { CONSTANTS } from '@constants';
import type { Kitchen, Meal, Sentence, ShoppingItem } from '@models';
import { daysBetween } from './days.helper';
import { isFresh } from './freshness.helper';
import { sinceWhen, wallClockOf } from './wall-clock.helper';
import { inLetters, plainOf, shortOf } from './words.helper';

/**
 * Says what there is to eat tonight and what is left to buy, as a sentence does. The plan holds for the days menu told of;
 * the list does not: one that is not of now says when it is of.
 *
 * @param kitchen - what menu said; nothing when it is not connected.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place.
 * @returns the sentence: the main dish of the evening and what is missing, or that nobody knows.
 */
export function kitchenWordsOf(kitchen: Kitchen | undefined, now: number, timeZone: string): Sentence {
  const { NOT_CONNECTED, NOT_PLANNED, UNKNOWN, DISH_LETTERS } = CONSTANTS.KITCHEN;
  if (kitchen === undefined) return NOT_CONNECTED;
  const { readAt, shopping } = kitchen;
  if (readAt === undefined) return { lead: UNKNOWN, rest: 'L’app menu non risponde.' };
  const when = sinceWhen(readAt, now, timeZone);
  if (daysLeftOf(kitchen, now, timeZone) === 0) return { lead: UNKNOWN, rest: `Ho letto il menu ${when}.` };
  const { dishes = [] } = dinnerOf(kitchen, now, timeZone) ?? {};
  const [main] = dishes;
  const title = main && shortOf(main.title.trim().replace(/\.+$/, ''), DISH_LETTERS);
  return {
    // A title can end with a mark of its own, or with the dots of a long one.
    lead: title === undefined ? NOT_PLANNED : `${title}.`.replace(/([!?…])\.$/, '$1'),
    rest: isFresh(kitchen, now)
      ? shoppingWordsOf(
          shopping,
          dishes.map(({ id }) => id),
        )
      : `Spesa letta ${when}.`,
  };
}

/**
 * @param kitchen - what menu said.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place.
 * @returns the dinner of the evening; nothing when none is planned, or nobody knows.
 */
export function dinnerOf(kitchen: Kitchen, now: number, timeZone: string): Meal | undefined {
  if (daysLeftOf(kitchen, now, timeZone) === 0) return undefined;
  const { day: today } = wallClockOf(now, timeZone);
  return kitchen.days.find(({ day }) => day === today)?.dinner;
}

/**
 * @param items - some lines of the shopping list.
 * @returns the name of each thing, once: two recipes can need the same one, and write it in another way. As menu does, it
 *   is the name of one only when one is enough for all of them.
 */
export function namesOf(items: readonly ShoppingItem[]): string[] {
  const things = Map.groupBy(items, ({ name }) => plainOf(name));
  return [...things.values()].flatMap(lines => {
    const counted = lines.flatMap(({ pieces }) => pieces ?? []);
    const isOne = counted.length > 0 && counted.reduce((sum, pieces) => sum + pieces) <= 1;
    const names = lines.map(({ name }) => name);
    const plurals = lines.flatMap(({ namePlural }) => namePlural ?? []);
    return (isOne ? names : [...plurals, ...names]).slice(0, 1);
  });
}

/**
 * @param kitchen - what menu said.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place.
 * @returns how many of the days it told of are left, with today: 7 on the first one, and none when nobody knows what there
 *   is today. A phone can keep a report for weeks, and where one goes it can still be the day before.
 */
export function daysLeftOf({ from }: Kitchen, now: number, timeZone: string): number {
  if (from === undefined) return 0;
  const gone = daysBetween(from, wallClockOf(now, timeZone).day);
  return gone < 0 ? 0 : Math.max(0, CONSTANTS.KITCHEN.DAYS - gone);
}

/**
 * @param shopping - what is left of the shopping list.
 * @param recipes - the recipes of the evening, by their ids.
 * @returns what is missing for them, or how long the list is, or that there is something to look for at home.
 */
function shoppingWordsOf(shopping: readonly ShoppingItem[], recipes: readonly string[]): string {
  const toBuy = shopping.filter(({ status }) => status === 'to_buy');
  const missing = namesOf(toBuy.filter(({ recipeId }) => recipeId !== undefined && recipes.includes(recipeId))).length;
  if (missing > 0) return missing === 1 ? 'Manca una cosa.' : `Mancano ${inLetters(missing)} cose.`;
  const listed = namesOf(toBuy).length;
  if (listed > 0) return listed === 1 ? 'In lista c’è una cosa.' : `In lista ci sono ${inLetters(listed)} cose.`;
  return shopping.length > 0 ? 'Dai un’occhiata in dispensa.' : 'Niente da comprare.';
}
