import { CONSTANTS } from '@constants';
import type { Appointment, Condition, DayRow, HourRow, IconName, Report, SoonRow, Weather, WeatherDay } from '@models';
import { appointmentsOf, moveOf } from './agenda.helper';
import { wetSpells } from './day-line.helper';
import { addDays, weekdayOf } from './days.helper';
import { weatherDayAt } from './sky.helper';
import { atHour, hourOf, untilEnd, wallClockOf } from './wall-clock.helper';
import { capitalOf, degreesOf, lengthOf } from './words.helper';

/**
 * Lists what comes next, under the line of the day: a few appointments, the first thing that falls and the wind.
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
  const left = appointmentsOf(report, day).filter(({ time }) => !time || time.end > now);
  // The next one to move for is always there: it takes the last place when others, such as two whole days, are before it.
  const next = left
    .flatMap(appointment => {
      const { time } = appointment;
      return time && beginsThen(time.start) ? [{ appointment, time }] : [];
    })
    .sort((one, two) => moveOf(one) - moveOf(two))
    .at(0)?.appointment;
  const first = left.slice(0, CONSTANTS.AGENDA.SOON);
  const listed = next && !first.includes(next) ? [...first.slice(0, -1), next] : first;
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
  const leaving = next?.departure;
  const departure = leaving && {
    from: leaving.at,
    row: {
      id: 'departure',
      mark: 'departure' as const,
      time: beginsThen(leaving.at) ? hourOf(leaving.at, timeZone) : undefined,
      text: `${leavingOf(leaving, beginsThen(leaving.at), now, timeZone)} (${lengthOf(leaving.minutes)} in auto)`,
    },
  };
  const days = report.weather?.days ?? [];
  const midnight = days.find(each => each.day === day)?.from ?? now;
  // The midnight after, and not a day later: when the clocks change, the day lasts an hour less or an hour more.
  const end = days.find(({ from }) => from > midnight)?.from ?? midnight + CONSTANTS.DAY_MS;
  const spell = wetSpells(report, Math.max(now, midnight), end).at(0);
  const falls = spell && {
    from: spell.from,
    row: {
      id: 'weather',
      mark: spell.condition,
      time: beginsThen(spell.from) ? hourOf(spell.from, timeZone) : undefined,
      text: `${capitalOf(CONSTANTS.CONDITIONS[spell.condition].word)} ${untilEnd(spell.to, day, today, timeZone)}`,
    },
  };
  const wind = report.weather?.winds.find(({ from, to }) => to > Math.max(now, midnight) && from < end);
  const blows = wind && {
    from: wind.from,
    row: {
      id: 'wind',
      mark: 'wind' as const,
      time: beginsThen(wind.from) ? hourOf(wind.from, timeZone) : undefined,
      text: `Vento forte ${untilEnd(wind.to, day, today, timeZone)}`,
    },
  };
  return [...appointments, ...[departure, falls, blows].filter(each => each !== undefined)]
    .sort((one, two) => one.from - two.from)
    .map(({ row }) => row);
}

/**
 * @param departure - when to leave for the next appointment of the list.
 * @param hasHour - whether its hour is beside the words: one of tonight, under tomorrow, is in them.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place.
 * @returns the words: `Si parte`, `Si parte stasera alle 23:45`, `È ora di partire`.
 */
function leavingOf(
  { at }: NonNullable<Appointment['departure']>,
  hasHour: boolean,
  now: number,
  timeZone: string,
): string {
  if (at <= now) return 'È ora di partire';
  return hasHour ? 'Si parte' : `Si parte stasera ${atHour(at, timeZone)}`;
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
  const isWindy = (from: number): boolean => weather.winds.some(wind => wind.from <= from && from < wind.to);
  return next.map(({ from, condition, temperature, chance = 0, gusts }) => ({
    from,
    label: from <= now ? 'Ora' : hourOf(from, timeZone).replace(':00', ''),
    icon: iconOf(condition, isDark(weatherDayAt(weather, from), from)),
    word: CONSTANTS.CONDITIONS[condition].word,
    temperature: degreesOf(temperature),
    chance: chance >= CONSTANTS.LEAST_CHANCE ? `${chance}%` : undefined,
    gusts: isWindy(from) ? gusts : undefined,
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
