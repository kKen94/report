import { CONSTANTS } from '@constants';

/**
 * Days and hours in a time zone, always named: the machine's own is never read. A day is a `YYYY-MM-DD` text, which has
 * no zone and is never made of 24 hours: one of 23 and one of 25 come every year.
 */

/**
 * @param instant - a moment.
 * @param timeZone - the IANA name of a zone.
 * @returns the moment, on the clock and the calendar there.
 */
function zoned(instant: Date, timeZone: string): Temporal.ZonedDateTime {
  return Temporal.Instant.fromEpochMilliseconds(instant.getTime()).toZonedDateTimeISO(timeZone);
}

/**
 * @param instant - a moment.
 * @param timeZone - the IANA name of a zone.
 * @returns the day it is there, as `YYYY-MM-DD`.
 */
export function dayAt(instant: Date, timeZone: string): string {
  return zoned(instant, timeZone).toPlainDate().toString();
}

/**
 * @param instant - a moment.
 * @param timeZone - the IANA name of a zone.
 * @returns the hour the clock shows there, from 0 to 23.
 */
export function hourAt(instant: Date, timeZone: string): number {
  return zoned(instant, timeZone).hour;
}

/**
 * @param instant - a moment.
 * @param timeZone - the IANA name of a zone.
 * @returns what the clock shows there, as `07:05`, so that two of a day can be compared as texts.
 */
export function timeAt(instant: Date, timeZone: string): string {
  return zoned(instant, timeZone).toPlainTime().toString({ smallestUnit: 'minute' });
}

/**
 * @param instant - a moment.
 * @param day - a day, as `YYYY-MM-DD`.
 * @param timeZone - the IANA name of a zone.
 * @returns whether it is in the hours of that day, there, in which people are outside.
 */
export function isByDay(instant: Date, day: string, timeZone: string): boolean {
  const { FROM, TO } = CONSTANTS.WEATHER.DAYTIME;
  const hour = hourAt(instant, timeZone);
  return hour >= FROM && hour < TO && dayAt(instant, timeZone) === day;
}

/**
 * @param day - a day, as `YYYY-MM-DD`.
 * @param timeZone - the IANA name of a zone.
 * @returns when the day begins there: its midnight or, where the clocks skip it, the first moment after.
 */
export function startOfDay(day: string, timeZone: string): Date {
  return new Date(Temporal.PlainDate.from(day).toZonedDateTime(timeZone).epochMilliseconds);
}

/**
 * @param day - a day, as `YYYY-MM-DD`.
 * @param days - how many days after it; before it when negative.
 * @returns that day.
 */
export function addDays(day: string, days: number): string {
  return Temporal.PlainDate.from(day).add({ days }).toString();
}

/**
 * @param from - a day, as `YYYY-MM-DD`.
 * @param to - another one.
 * @returns how many days there are from one to the other; negative when the other comes before.
 */
export function daysBetween(from: string, to: string): number {
  return Temporal.PlainDate.from(from).until(to).days;
}

/**
 * @param text - a text.
 * @returns whether it is a day of the calendar, written `YYYY-MM-DD`: `2026-02-30` is not.
 */
export function isDay(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  try {
    return Temporal.PlainDate.from(text, { overflow: 'reject' }).toString() === text;
  } catch {
    return false;
  }
}

/**
 * @param name - a name.
 * @returns whether it is the name of a time zone, among those this Node knows.
 */
export function isTimeZone(name: string): boolean {
  if (!CONSTANTS.TIME_ZONE_NAME.test(name)) return false;
  try {
    // A calendar asks for each of its repeats: this takes a microsecond, a formatter of Intl twenty or more.
    return zoned(new Date(0), name).timeZoneId !== '';
  } catch {
    return false;
  }
}

/**
 * Reads the time on a clock somewhere as a moment. An hour the clocks skip is read as if they had not, and of one that
 * comes twice the first is taken, as the calendars do.
 *
 * @param clock - the day and the time the clock shows.
 * @param timeZone - the IANA name of the zone the clock is in.
 * @returns the moment.
 */
export function momentOf(clock: Temporal.PlainDateTimeLike, timeZone: string): Date {
  return new Date(Temporal.PlainDateTime.from(clock).toZonedDateTime(timeZone).epochMilliseconds);
}

/**
 * @param day - a day, as `YYYY-MM-DD`.
 * @param hour - an hour, from 0 to 23.
 * @param timeZone - the IANA name of the zone.
 * @returns when the clock shows that hour there, on that day.
 */
export function atHour(day: string, hour: number, timeZone: string): Date {
  return momentOf(Temporal.PlainDate.from(day).toPlainDateTime({ hour }), timeZone);
}
