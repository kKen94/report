import { CONSTANTS } from '@constants';
import type { Moment, Sky } from '@models';
import { addDays, dayAt, hourAt } from './zoned-time.helper.ts';

/**
 * @param at - a moment, in milliseconds since 1970.
 * @param sky - where it is.
 * @returns the hour the clock shows there.
 */
export function clockHour(at: number, { timeZone }: Pick<Sky, 'timeZone'>): number {
  return hourAt(new Date(at), timeZone);
}

/**
 * Joins a preposition to an hour, as Italian does: `alle 17`, `dall’una`, `di mezzanotte`.
 *
 * @param preposition - the preposition alone.
 * @param hour - the hour, from 0 to 23.
 * @returns the two together.
 */
export function oclock(preposition: 'a' | 'da' | 'di', hour: number): string {
  if (hour === 0) return `${preposition} mezzanotte`;
  const joined = { a: 'all', da: 'dall', di: 'dell' }[preposition];
  return hour === 1 ? `${joined}’una` : `${joined}e ${hour}`;
}

/**
 * Says until when something lasts, as a person would: the hour when it is close, `domani` when it is not.
 *
 * @param to - when it ends, in milliseconds since 1970.
 * @param now - the moment it is said.
 * @param sky - where it is.
 * @returns the words, from `fino` on.
 */
export function untilHour(to: number, now: Moment, { timeZone }: Pick<Sky, 'timeZone'>): string {
  const end = clockHour(to, { timeZone });
  if (to <= now.midnight) return `fino ${oclock('a', end)}`;
  const isTomorrow = dayAt(new Date(to), timeZone) === addDays(now.day.day, 1);
  if (!isTomorrow || end > 6) return 'fino a domani';
  return now.hour >= CONSTANTS.HEADLINES.LATE_HOUR ? `fino ${oclock('a', end)}` : 'fino a stanotte';
}
