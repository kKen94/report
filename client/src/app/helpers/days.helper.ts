import { CONSTANTS } from '@constants';
import { DAY_FORMATS } from './day-formats.helper';
import { capitalOf } from './words.helper';

/**
 * @param day - a day, as `YYYY-MM-DD`.
 * @returns the noon of that day in UTC.
 * @throws Error when it is not a day that exists, written like that.
 */
function noonOf(day: string): Date {
  const noon = new Date(`${day}T12:00:00Z`);
  // A day that does not exist, such as 2026-02-30, rolls over into the next month in some browsers: the round trip
  // catches it, and anything not written as YYYY-MM-DD.
  if (Number.isNaN(noon.getTime()) || noon.toISOString().slice(0, 10) !== day) {
    throw new Error(`Not a day written as YYYY-MM-DD: '${day}'.`);
  }
  return noon;
}

/**
 * @param day - a day, as `YYYY-MM-DD`.
 * @param days - how many days after it; before it, when negative.
 * @returns the other day.
 */
export function addDays(day: string, days: number): string {
  // In UTC every day lasts 24 hours.
  return new Date(noonOf(day).getTime() + days * CONSTANTS.DAY_MS).toISOString().slice(0, 10);
}

/**
 * @param from - a day, as `YYYY-MM-DD`.
 * @param to - another one.
 * @returns how many days there are from one to the other; negative when the other comes before.
 */
export function daysBetween(from: string, to: string): number {
  return Math.round((noonOf(to).getTime() - noonOf(from).getTime()) / CONSTANTS.DAY_MS);
}

/**
 * @param day - a day, as `YYYY-MM-DD`.
 * @returns its name: `lunedì`.
 */
export function weekdayOf(day: string): string {
  return DAY_FORMATS.weekday.format(noonOf(day));
}

/**
 * @param day - a day, as `YYYY-MM-DD`.
 * @returns its name in three letters, and its number: `lun` and `4`.
 */
export function shortDayOf(day: string): { short: string; number: string } {
  return { short: DAY_FORMATS.shortWeekday.format(noonOf(day)), number: String(noonOf(day).getUTCDate()) };
}

/**
 * @param day - a day, as `YYYY-MM-DD`.
 * @returns it whole, without the year: `lunedì 4 gennaio`.
 */
export function dayLabelOf(day: string): string {
  const noon = noonOf(day);
  return `${DAY_FORMATS.weekday.format(noon)} ${noon.getUTCDate()} ${DAY_FORMATS.month.format(noon)}`;
}

/**
 * Writes a date inside a sentence, where the article changes with the number.
 *
 * @param day - the day, as `YYYY-MM-DD`.
 * @param before - the word before it: `il` for the day itself, `al` after «fino», `dal` for the first of many.
 * @returns the date: `il 4 gennaio`, `l’8 gennaio`, `il 1° gennaio`; `al 4 gennaio`, `all’8 gennaio`.
 */
export function dateIn(day: string, before: 'il' | 'al' | 'dal'): string {
  const noon = noonOf(day);
  const number = noon.getUTCDate();
  const month = DAY_FORMATS.month.format(noon);
  if (number === 8 || number === 11) return `${before === 'il' ? 'l’' : `${before}l’`}${number} ${month}`;
  return `${before} ${number === 1 ? '1°' : number} ${month}`;
}

/**
 * Names a day as a sentence does, by how far it is.
 *
 * @param day - the day, as `YYYY-MM-DD`.
 * @param today - the day it is.
 * @returns the day: `ieri`, `oggi`, `domani`; within a week `giovedì`; past it `il 4 gennaio`.
 */
export function dayIn(day: string, today: string): string {
  const days = daysBetween(today, day);
  return CONSTANTS.NEAR_DAYS[days + 1] ?? (Math.abs(days) < 7 ? weekdayOf(day) : dateIn(day, 'il'));
}

/**
 * @param day - a day, as `YYYY-MM-DD`.
 * @param today - the day it is.
 * @returns its name over what there is in it: `Ieri`, `Oggi`, `Domani`, `Giovedì 31 dicembre`.
 */
export function dayTitleOf(day: string, today: string): string {
  return capitalOf(CONSTANTS.NEAR_DAYS[daysBetween(today, day) + 1] ?? dayLabelOf(day));
}

/**
 * Writes the days something lasts.
 *
 * @param from - the first one, as `YYYY-MM-DD`.
 * @param to - the last one.
 * @returns the days: `dal 6 all’11 febbraio`, `dal 30 gennaio al 2 febbraio`; `il 6 febbraio` when it is one.
 */
export function spanOf(from: string, to: string): string {
  if (from === to) return dateIn(from, 'il');
  const start = dateIn(from, 'dal');
  // Two days of the same month say it once.
  const isSameMonth = from.slice(0, 7) === to.slice(0, 7);
  return `${isSameMonth ? start.slice(0, start.lastIndexOf(' ')) : start} ${dateIn(to, 'al')}`;
}

/**
 * @param days - how many days there are to a day: 0 is today, 1 is tomorrow.
 * @returns how far it is, in words: `oggi`, `domani`, `tra 4 giorni`, `ieri`, `3 giorni fa`.
 */
export function inDays(days: number): string {
  return CONSTANTS.NEAR_DAYS[days + 1] ?? (days > 0 ? `tra ${days} giorni` : `${-days} giorni fa`);
}
