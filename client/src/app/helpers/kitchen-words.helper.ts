import { CONSTANTS } from '@constants';
import type { Kitchen, Meal, Sentence, ShoppingItem } from '@models';
import { daysBetween } from './days.helper';
import { sinceWhen, wallClockOf } from './wall-clock.helper';
import { inLetters, shortOf } from './words.helper';

/**
 * Says what there is to eat tonight and what is left to buy, as a sentence does.
 *
 * @param kitchen - what menu said; nothing when it is not connected.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place.
 * @returns the sentence: the main dish of the evening and what is missing, or that nobody knows.
 */
export function kitchenWordsOf(kitchen: Kitchen | undefined, now: number, timeZone: string): Sentence {
  const { NOT_CONNECTED, NOT_PLANNED, DISH_LETTERS } = CONSTANTS.KITCHEN;
  if (kitchen === undefined) return NOT_CONNECTED;
  const { readAt, shopping } = kitchen;
  if (!isWeekKnown(kitchen, now, timeZone)) {
    const rest =
      readAt === undefined ? 'L’app menu non risponde.' : `Ho letto il menu ${sinceWhen(readAt, now, timeZone)}.`;
    return { lead: 'Non so cosa si mangia.', rest };
  }
  const { dishes = [] } = dinnerOf(kitchen, now, timeZone) ?? {};
  const [main] = dishes;
  const title = main && shortOf(main.title.trim().replace(/\.+$/, ''), DISH_LETTERS);
  return {
    lead: title === undefined ? NOT_PLANNED : `${title}.`.replace('….', '…'),
    rest: shoppingWordsOf(
      shopping,
      dishes.map(({ id }) => id),
    ),
  };
}

/**
 * @param kitchen - what menu said.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place.
 * @returns the dinner of the evening; nothing when none is planned, or nobody knows.
 */
export function dinnerOf(kitchen: Kitchen, now: number, timeZone: string): Meal | undefined {
  if (!isWeekKnown(kitchen, now, timeZone)) return undefined;
  const { day: today } = wallClockOf(now, timeZone);
  return kitchen.days.find(({ day }) => day === today)?.dinner;
}

/**
 * @param items - some lines of the shopping list.
 * @returns the name of each thing, once: two recipes can need the same one.
 */
export function namesOf(items: readonly ShoppingItem[]): string[] {
  const names = items.map(({ name }) => name);
  const plain = names.map(name => name.toLocaleLowerCase(CONSTANTS.LOCALE));
  return names.filter((name, index) => plain.indexOf(name.toLocaleLowerCase(CONSTANTS.LOCALE)) === index);
}

/**
 * @param kitchen - what menu said.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place.
 * @returns whether today is one of the days it said something about: a phone can keep a report for weeks.
 */
export function isWeekKnown({ readAt }: Kitchen, now: number, timeZone: string): boolean {
  if (readAt === undefined) return false;
  const days = daysBetween(wallClockOf(readAt, timeZone).day, wallClockOf(now, timeZone).day);
  return days < CONSTANTS.KITCHEN.DAYS;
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
