import { CONSTANTS } from '@constants';

// A day is read at noon UTC, which is the same day in every time zone, and written in UTC: no zone is involved.
const WEEKDAY = new Intl.DateTimeFormat(CONSTANTS.LOCALE, { timeZone: 'UTC', weekday: 'long' });
const SHORT_WEEKDAY = new Intl.DateTimeFormat(CONSTANTS.LOCALE, { timeZone: 'UTC', weekday: 'short' });
const MONTH = new Intl.DateTimeFormat(CONSTANTS.LOCALE, { timeZone: 'UTC', month: 'long' });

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
  return WEEKDAY.format(noonOf(day));
}

/**
 * @param day - a day, as `YYYY-MM-DD`.
 * @returns its name in three letters, and its number: `lun` and `4`.
 */
export function shortDayOf(day: string): { short: string; number: string } {
  return { short: SHORT_WEEKDAY.format(noonOf(day)), number: String(noonOf(day).getUTCDate()) };
}

/**
 * @param day - a day, as `YYYY-MM-DD`.
 * @returns it whole, without the year: `lunedì 4 gennaio`.
 */
export function dayLabelOf(day: string): string {
  const noon = noonOf(day);
  return `${WEEKDAY.format(noon)} ${noon.getUTCDate()} ${MONTH.format(noon)}`;
}

/**
 * Writes a date inside a sentence, where the article changes with the number.
 *
 * @param day - the day, as `YYYY-MM-DD`.
 * @param before - the word before it: `il` for the day itself, `al` after «fino».
 * @returns the date: `il 4 gennaio`, `l’8 gennaio`, `il 1° gennaio`; `al 4 gennaio`, `all’8 gennaio`.
 */
export function dateIn(day: string, before: 'il' | 'al'): string {
  const noon = noonOf(day);
  const number = noon.getUTCDate();
  const month = MONTH.format(noon);
  if (number === 8 || number === 11) return `${before === 'il' ? 'l’' : 'all’'}${number} ${month}`;
  return `${before} ${number === 1 ? '1°' : number} ${month}`;
}

/**
 * @param days - how many days there are to a day: 0 is today, 1 is tomorrow.
 * @returns how far it is, in words: `oggi`, `domani`, `tra 4 giorni`, `ieri`, `3 giorni fa`.
 */
export function inDays(days: number): string {
  const near = { [-1]: 'ieri', 0: 'oggi', 1: 'domani' }[days];
  return near ?? (days > 0 ? `tra ${days} giorni` : `${-days} giorni fa`);
}
