import { CONSTANTS } from '@constants';
import type { WallClock } from '@models';
import { dateIn, daysBetween, weekdayOf } from './days.helper';

/**
 * Reads a moment as a calendar and a clock show it in a place: every hour of the app is the one there, never the
 * phone's.
 *
 * @param instant - the moment, in milliseconds since 1970.
 * @param timeZone - the time zone of the place, such as `Europe/Rome`.
 * @returns the day and the minutes since midnight.
 */
export function wallClockOf(instant: number, timeZone: string): WallClock {
  const format = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
  // The options above make formatToParts return these five parts, every time.
  const { year, month, day, hour, minute } = Object.fromEntries(
    format.formatToParts(instant).map(({ type, value }) => [type, value]),
  ) as Record<'year' | 'month' | 'day' | 'hour' | 'minute', string>;
  return { day: `${year}-${month}-${day}`, minutes: Number(hour) * 60 + Number(minute) };
}

/**
 * @param day - a day, as `YYYY-MM-DD`.
 * @param timeZone - the time zone of a place.
 * @returns the moment it begins there, in milliseconds since 1970.
 */
export function startOf(day: string, timeZone: string): number {
  /** How far a moment is from that midnight, by the clocks there. */
  const past = (instant: number): number => {
    const clock = wallClockOf(instant, timeZone);
    return (daysBetween(day, clock.day) * CONSTANTS.DAY_MINUTES + clock.minutes) * CONSTANTS.MINUTE_MS;
  };
  const near = Date.parse(`${day}T00:00:00Z`);
  const found = near - past(near);
  // The clocks there can change between the two.
  return found - past(found);
}

/**
 * @param instant - a moment.
 * @param timeZone - the time zone of the place.
 * @returns the hour there: `7:05`.
 */
export function hourOf(instant: number, timeZone: string): string {
  const { minutes } = wallClockOf(instant, timeZone);
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`;
}

/**
 * Writes an hour inside a sentence. Its two words stay on the same line.
 *
 * @param instant - the moment.
 * @param timeZone - the time zone of the place.
 * @returns the hour, with what goes before it: `alle 14`, `alle 14:30`, `all’una`, `a mezzanotte`.
 */
export function atHour(instant: number, timeZone: string): string {
  const { minutes } = wallClockOf(instant, timeZone);
  if (minutes === 0) return 'a mezzanotte';
  if (minutes === 60) return 'all’una';
  const text = hourOf(instant, timeZone).replace(':00', '');
  return minutes > 60 && minutes < 120 ? `all’${text}` : `alle\u00a0${text}`;
}

/**
 * Says what time it is.
 *
 * @param instant - the moment.
 * @param timeZone - the time zone of the place.
 * @returns the hour, with the verb that goes with it: `sono le 14:11`, `è l’1:11`.
 */
export function itIs(instant: number, timeZone: string): string {
  const text = hourOf(instant, timeZone);
  return text.startsWith('1:') ? `è l’${text}` : `sono le\u00a0${text}`;
}

/**
 * Writes when something ends.
 *
 * @param end - the moment it ends.
 * @param day - the day it is written under, as `YYYY-MM-DD`.
 * @param today - the day it is.
 * @param timeZone - the time zone of the place.
 * @returns the end: `fino alle 16`, or the day when it is another one: `fino a domenica`, `fino al 3 marzo`.
 */
export function untilEnd(end: number, day: string, today: string, timeZone: string): string {
  const { day: lastDay, minutes } = wallClockOf(end, timeZone);
  const days = daysBetween(day, lastDay);
  // Midnight is where a day ends, not a part of the next one.
  if (days <= 0 || (days === 1 && minutes === 0)) return `fino ${atHour(end, timeZone)}`;
  if (days === 1) return `fino a ${day === today ? 'domani' : weekdayOf(lastDay)} ${atHour(end, timeZone)}`;
  return days < 7 ? `fino a ${weekdayOf(lastDay)}` : `fino ${dateIn(lastDay, 'al')}`;
}

/**
 * Writes when something was last heard of.
 *
 * @param instant - the moment.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place.
 * @returns the moment: `alle 14:05`, `ieri alle 14:05`, `giovedì alle 14:05`, `il 4 gennaio`.
 */
export function sinceWhen(instant: number, now: number, timeZone: string): string {
  const { day } = wallClockOf(instant, timeZone);
  const days = daysBetween(day, wallClockOf(now, timeZone).day);
  if (days <= 0) return atHour(instant, timeZone);
  if (days === 1) return `ieri ${atHour(instant, timeZone)}`;
  return days < 7 ? `${weekdayOf(day)} ${atHour(instant, timeZone)}` : dateIn(day, 'il');
}
