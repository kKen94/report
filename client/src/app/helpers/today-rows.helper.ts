import { CONSTANTS } from '@constants';
import type { Condition, DayRow, HourRow, IconName, Report, SoonRow, Weather, WeatherDay } from '@models';
import { appointmentsOf } from './agenda.helper';
import { wetSpells } from './day-line.helper';
import { addDays, weekdayOf } from './days.helper';
import { weatherDayAt } from './sky.helper';
import { hourOf, untilEnd, wallClockOf } from './wall-clock.helper';
import { capitalOf, degreesOf, lengthOf } from './words.helper';

/**
 * Lists what comes next, under the line of the day: a few appointments, and the first thing that falls.
 *
 * @param report - the report.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place.
 * @param isTomorrow - whether the line is tomorrow's: then so is the list.
 * @returns the rows, as they start.
 */
export function soonRowsOf(report: Report, now: number, timeZone: string, isTomorrow: boolean): SoonRow[] {
  const { day: today } = wallClockOf(now, timeZone);
  const day = isTomorrow ? addDays(today, 1) : today;
  // Only what begins in the day of the list has an hour there: tonight's dinner, under tomorrow, would be tomorrow's.
  const beginsThen = (start: number): boolean => start > now && wallClockOf(start, timeZone).day === day;
  const listed = appointmentsOf(report, day)
    .filter(({ time }) => !time || time.end > now)
    .slice(0, CONSTANTS.AGENDA.SOON);
  const appointments = listed.map(({ id, title, time }) => ({
    from: time?.start ?? 0,
    row: {
      id,
      mark: 'appointment' as const,
      time: time && beginsThen(time.start) ? hourOf(time.start, timeZone) : undefined,
      text: time && !beginsThen(time.start) ? `${title}, ${untilEnd(time.end, day, today, timeZone)}` : title,
    },
  }));
  // Of the next one alone: for the others the traffic still has time to change.
  const next = listed.find(({ time }) => time && time.start > now)?.departure;
  const isLate = next !== undefined && next.at <= now;
  const departure = next && {
    from: next.at,
    row: {
      id: 'departure',
      mark: 'departure' as const,
      time: isLate ? undefined : hourOf(next.at, timeZone),
      text: `${isLate ? 'È ora di partire' : 'Si parte'} (${lengthOf(next.minutes)} in auto)`,
    },
  };
  const midnight = report.weather?.days.find(each => each.day === day)?.from ?? now;
  const spell = wetSpells(report, Math.max(now, midnight), midnight + CONSTANTS.DAY_MS).at(0);
  const falls = spell && {
    from: spell.from,
    row: {
      id: 'weather',
      mark: spell.condition,
      time: beginsThen(spell.from) ? hourOf(spell.from, timeZone) : undefined,
      text: `${capitalOf(CONSTANTS.CONDITIONS[spell.condition].word)} ${untilEnd(spell.to, day, today, timeZone)}`,
    },
  };
  return [...appointments, ...(departure ? [departure] : []), ...(falls ? [falls] : [])]
    .sort((one, two) => one.from - two.from)
    .map(({ row }) => row);
}

/**
 * Lists the hours of weather from the one it is.
 *
 * @param weather - the weather.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place.
 * @returns the next hours; fewer when the forecast ends before.
 */
export function hourRowsOf(weather: Weather, now: number, timeZone: string): HourRow[] {
  const next = weather.hours.filter(({ from }) => from + CONSTANTS.HOUR_MS > now).slice(0, CONSTANTS.HOURS_SHOWN);
  return next.map(({ from, condition, temperature, chance = 0 }) => ({
    from,
    label: from <= now ? 'Ora' : hourOf(from, timeZone).replace(':00', ''),
    icon: iconOf(condition, isDark(weatherDayAt(weather, from), from)),
    word: CONSTANTS.CONDITIONS[condition].word,
    temperature: degreesOf(temperature),
    chance: chance >= CONSTANTS.LEAST_CHANCE ? `${chance}%` : undefined,
  }));
}

/**
 * Lists the days of weather after today, each with its temperatures among those of all of them.
 *
 * @param weather - the weather.
 * @param now - the moment it is.
 * @returns the days.
 */
export function dayRowsOf(weather: Weather, now: number): DayRow[] {
  const days = weather.days.filter(({ from }) => from > now);
  const known = days.flatMap(({ low, high }) => (low === undefined || high === undefined ? [] : [low, high]));
  const coldest = Math.min(...known);
  // On days that are all alike the bars would have no length to be measured on.
  const span = Math.max(1, Math.max(...known) - coldest);
  return days.map(({ day, condition, low, high }, index) => ({
    day,
    name: index === 0 && isTomorrow(weather, day, now) ? 'Domani' : capitalOf(weekdayOf(day)),
    icon: CONSTANTS.CONDITIONS[condition].icon,
    word: CONSTANTS.CONDITIONS[condition].word,
    low: degreesOf(low),
    high: degreesOf(high),
    range:
      low === undefined || high === undefined
        ? undefined
        : { from: ((low - coldest) / span) * 100, size: ((high - low) / span) * 100 },
  }));
}

/**
 * Writes the weather of an hour, over the line of the day.
 *
 * @param weather - the weather.
 * @param instant - the moment.
 * @returns the temperature and the weather: `11°, pioggia`; nothing when the forecast does not reach the moment.
 */
export function readingAt(weather: Weather | undefined, instant: number): string {
  const hour = weather?.hours.findLast(({ from }) => from <= instant && instant < from + CONSTANTS.HOUR_MS);
  if (!hour) return '';
  const { word } = CONSTANTS.CONDITIONS[hour.condition];
  return hour.temperature === undefined ? word : `${degreesOf(hour.temperature)}, ${word}`;
}

/**
 * Writes the temperatures of tomorrow, over the line of the day once it is tomorrow's.
 *
 * @param weather - the weather.
 * @param now - the moment it is.
 * @returns the lowest and the highest: `Domani, da −1° a 7°`.
 */
export function tomorrowReading(weather: Weather | undefined, now: number): string {
  const tomorrow = weather?.days.find(({ from }) => from > now);
  if (tomorrow?.low === undefined || tomorrow.high === undefined) return 'Domani';
  return `Domani, da ${degreesOf(tomorrow.low)} a ${degreesOf(tomorrow.high)}`;
}

/**
 * @param weather - the weather.
 * @param day - the first day after the moment it is.
 * @param now - the moment it is.
 * @returns whether it is tomorrow: in a report read days later it may not be.
 */
function isTomorrow(weather: Weather, day: string, now: number): boolean {
  const today = weatherDayAt(weather, now);
  return today !== undefined && addDays(today.day, 1) === day;
}

/**
 * @param day - the day of weather of an hour.
 * @param from - when the hour begins.
 * @returns whether the sun is down for most of it.
 */
function isDark(day: WeatherDay | undefined, from: number): boolean {
  if (!day || day.sun === 'always') return false;
  if (day.sun === 'never') return true;
  const middle = from + CONSTANTS.HOUR_MS / 2;
  return middle < day.sun.rise || middle > day.sun.set;
}

/**
 * @param condition - a weather.
 * @param dark - whether the sun is down.
 * @returns its small drawing.
 */
function iconOf(condition: Condition, dark: boolean): IconName {
  const { icon, night } = CONSTANTS.CONDITIONS[condition];
  return dark ? night : icon;
}
