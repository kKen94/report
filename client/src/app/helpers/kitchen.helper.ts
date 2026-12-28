import { CONSTANTS } from '@constants';
import type { InfoRow, KitchenPage, KitchenTile, Meal, MealDay, Report, ShoppingItem } from '@models';
import { dayIn } from './days.helper';
import { updatedOf } from './freshness.helper';
import { daysLeftOf, dinnerOf, kitchenWordsOf, namesOf } from './kitchen-words.helper';
import { zoneOf } from './report.helper';
import { wallClockOf } from './wall-clock.helper';
import { capitalOf, inLetters, lengthOf, plainOf, shortOf } from './words.helper';

/**
 * Makes the page of the kitchen: the dinner of the evening, what to buy, and what there is to eat in the next days.
 *
 * @param report - the report.
 * @param now - the moment it is.
 * @returns the page; without menu, that it is needed.
 */
export function kitchenPageOf(report: Report, now: number): KitchenPage {
  const { kitchen } = report;
  const timeZone = zoneOf(report);
  const words = kitchenWordsOf(kitchen, now, timeZone);
  if (!kitchen) {
    const nothing = { fact: undefined, shopping: undefined, meals: undefined, updated: undefined, links: undefined };
    return { words, hasDinner: false, ...nothing };
  }
  const { address, days, shopping } = kitchen;
  const { day: today, minutes } = wallClockOf(now, timeZone);
  const dinner = dinnerOf(kitchen, now, timeZone);
  const recipe = dinner?.dishes[0]?.id;
  const daysLeft = daysLeftOf(kitchen, now, timeZone);
  return {
    words,
    fact: dinner && factOf(dinner),
    hasDinner: dinner !== undefined,
    shopping: daysLeft > 0 ? { id: 'shopping', title: 'Da comprare', rows: shoppingRowsOf(shopping) } : undefined,
    meals:
      daysLeft > 0
        ? {
            id: 'meals',
            title: 'In programma',
            rows: mealRowsOf(days, today, minutes),
            // On the last day menu told of, that nothing is planned after it is not known.
            empty: daysLeft > 1 ? CONSTANTS.KITCHEN.NOTHING_AHEAD : CONSTANTS.KITCHEN.UNKNOWN_AHEAD,
          }
        : undefined,
    updated: updatedOf(kitchen, now, timeZone),
    links: {
      home: address,
      shopping: `${address}/spesa`,
      week: `${address}/settimana`,
      recipe: recipe && `${address}/ricette/${encodeURIComponent(recipe)}`,
    },
  };
}

/**
 * Makes the tile of the kitchen.
 *
 * @param report - the report.
 * @param now - the moment it is.
 * @returns the dinner of the evening and what is missing, and whether there is something on the plate.
 */
export function kitchenTileOf(report: Report, now: number): KitchenTile {
  const { kitchen } = report;
  if (!kitchen) return { line: 'Nessun menu collegato', hasDinner: false };
  const timeZone = zoneOf(report);
  const { lead, rest } = kitchenWordsOf(kitchen, now, timeZone);
  return {
    line: `${lead} ${rest}`.replace(/\.$/, ''),
    hasDinner: dinnerOf(kitchen, now, timeZone) !== undefined,
  };
}

/**
 * @param meal - the dinner of the evening.
 * @returns how long it takes, which is what its longest dish does, for how many it is, and what goes with the main one.
 */
function factOf({ servings, dishes }: Meal): { title: string; text: string } {
  const sides = dishes.slice(1).map(({ title }) => title);
  const people = servings === 1 ? 'una persona' : inLetters(servings);
  return {
    title: lengthOf(Math.max(...dishes.map(({ minutes }) => minutes))),
    text: [
      `per ${people}`,
      ...(sides.length > 0 ? [`con ${shortOf(sides.join(' e '), CONSTANTS.KITCHEN.SIDES_LETTERS)}`] : []),
    ].join(', '),
  };
}

/**
 * @param shopping - what is left of the shopping list.
 * @returns a line for each part of the shop with something to buy in it, and one for what to look for at home first.
 */
function shoppingRowsOf(shopping: readonly ShoppingItem[]): InfoRow[] {
  const { PLACES, AT_HOME } = CONSTANTS.KITCHEN;
  const listed = shopping.filter(({ status }) => status === 'to_buy');
  const known = new Map(listed.filter(({ aisle }) => aisle in PLACES).map(({ name, aisle }) => [plainOf(name), aisle]));
  // Each thing is in one part of the shop. What is usually at home, and is not there, goes with the same thing for another
  // recipe, or on the shelves: menu puts it there too.
  const toBuy = Map.groupBy(listed, ({ name }) => known.get(plainOf(name)) ?? 'shelf');
  const rows = Object.entries(PLACES).map(([id, { title, icon }]) => ({
    id,
    icon,
    title,
    names: namesOf(toBuy.get(id as ShoppingItem['aisle']) ?? []),
  }));
  const atHome = { id: 'at_home', ...AT_HOME, names: namesOf(shopping.filter(({ status }) => status === 'to_check')) };
  return [...rows, atHome]
    .filter(({ names }) => names.length > 0)
    .map(({ names, ...row }) => ({ ...row, detail: names.join(', ') }));
}

/**
 * @param days - the days with something planned.
 * @param today - the day it is, as `YYYY-MM-DD`.
 * @param minutes - the minutes since midnight.
 * @returns a line for each meal still ahead, but for the dinner of the evening, which the page opens with.
 */
function mealRowsOf(days: readonly MealDay[], today: string, minutes: number): InfoRow[] {
  return days
    .filter(({ day }) => day >= today)
    .flatMap(({ day, lunch, dinner }) => {
      const isToday = day === today;
      const name = capitalOf(dayIn(day, today));
      const isLunchAhead = !isToday || minutes < CONSTANTS.KITCHEN.LUNCH_ENDS;
      return [
        ...(lunch && isLunchAhead ? [mealRowOf(lunch, `${day} lunch`, 'sun', `${name} a pranzo`)] : []),
        ...(dinner && !isToday ? [mealRowOf(dinner, `${day} dinner`, 'moon', `${name} a cena`)] : []),
      ];
    });
}

/**
 * @param meal - a lunch or a dinner.
 * @param id - what tells its line from the others.
 * @param icon - its drawing.
 * @param detail - when it is.
 * @returns its line, with its dishes.
 */
function mealRowOf({ dishes }: Meal, id: string, icon: InfoRow['icon'], detail: string): InfoRow {
  return { id, icon, title: dishes.map(({ title }) => title).join(', '), detail };
}
