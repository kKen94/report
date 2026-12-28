import { CONSTANTS } from '@constants';

/**
 * @param day - a day, as `YYYY-MM-DD`.
 * @returns the name of its day of the week, in Italian: `lunedì`. The assistant reads it next to the day, and sees a
 * wrong one at a glance.
 */
export function toWeekday(day: string): string {
  return Temporal.PlainDate.from(day).toLocaleString(CONSTANTS.LOCALE, { weekday: 'long' });
}
