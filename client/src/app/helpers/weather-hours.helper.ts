import { CONSTANTS } from '@constants';
import type { Condition, CurvePiece, HourRow, IconName, Weather, WeatherDay, WeatherHour } from '@models';
import { weatherDayAt } from './sky.helper';
import { hourOf } from './wall-clock.helper';
import { windNameOf } from './weather-words.helper';
import { degreesOf } from './words.helper';

/**
 * @param weather - the weather; nothing when it is not known.
 * @param instant - a moment.
 * @returns the hour of weather it is in; nothing when the forecast does not reach it.
 */
export function weatherHourAt(weather: Weather | undefined, instant: number): WeatherHour | undefined {
  return weather?.hours.findLast(({ from }) => from <= instant && instant < from + CONSTANTS.HOUR_MS);
}

/**
 * @param weather - the weather.
 * @param day - one of its days.
 * @returns the hours it has, 23 or 25 of them when the clocks change; none when the forecast does not reach it.
 */
export function weatherHoursOn({ days, hours }: Weather, { day, from }: WeatherDay): WeatherHour[] {
  const end = days[days.findIndex(each => each.day === day) + 1]?.from ?? from + CONSTANTS.DAY_MS;
  return hours.filter(hour => hour.from >= from && hour.from < end);
}

/**
 * Lists the hours of weather from the one it is.
 *
 * @param weather - the weather.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place.
 * @returns a day of hours; fewer when the forecast ends before.
 */
export function nextHourRowsOf(weather: Weather, now: number, timeZone: string): HourRow[] {
  const next = weather.hours.filter(({ from }) => from + CONSTANTS.HOUR_MS > now);
  return hourRowsOf(weather, next.slice(0, CONSTANTS.WEATHER.HOURS_SHOWN), now, timeZone);
}

/**
 * Lists some hours of weather, one after the other.
 *
 * @param weather - the weather.
 * @param hours - the hours to list.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place.
 * @returns a row for each.
 */
export function hourRowsOf(weather: Weather, hours: readonly WeatherHour[], now: number, timeZone: string): HourRow[] {
  const { LEAST_CHANCE, LEAST_BAR, FULL_BAR_MM } = CONSTANTS.WEATHER;
  const curve = curveOf(hours.map(({ temperature }) => temperature));
  return hours.map(({ from, condition, temperature, chance = 0, rain = 0, wind, windFrom, gusts }, index) => ({
    from,
    label: from <= now && now < from + CONSTANTS.HOUR_MS ? 'Ora' : hourOf(from, timeZone).replace(':00', ''),
    icon: iconOf(condition, isDark(weatherDayAt(weather, from), from)),
    word: CONSTANTS.CONDITIONS[condition].word,
    temperature: degreesOf(temperature),
    curve: curve[index],
    chance: chance >= LEAST_CHANCE ? `${chance}%` : undefined,
    wet: rain > 0 ? Math.min(100, Math.max(LEAST_BAR, (rain / FULL_BAR_MM) * 100)) : undefined,
    wind: wind === undefined ? undefined : { speed: wind, ...arrowOf(windFrom) },
    gusts: weather.winds.some(strong => strong.from <= from && from < strong.to) ? gusts : undefined,
  }));
}

/**
 * Draws the line of some temperatures, a piece for each: it bends towards the temperature, and joins the next piece half
 * way, where both go the same direction.
 *
 * @param temperatures - the temperatures, one for each hour.
 * @returns the pieces, in hundredths from the top; nothing for a temperature that is not known.
 */
function curveOf(temperatures: readonly (number | undefined)[]): (CurvePiece | undefined)[] {
  const known = temperatures.filter(each => each !== undefined);
  const hottest = Math.max(...known);
  const coldest = Math.min(...known);
  // On a day that is always the same the line would jump from the top to the bottom for a degree.
  const span = Math.max(CONSTANTS.WEATHER.LEAST_DEGREES, hottest - coldest);
  const top = (hottest + coldest + span) / 2;
  const heights = temperatures.map(each => (each === undefined ? undefined : ((top - each) / span) * 100));
  return heights.map((bend, index) => {
    if (bend === undefined) return undefined;
    const start = ((heights[index - 1] ?? bend) + bend) / 2;
    const end = (bend + (heights[index + 1] ?? bend)) / 2;
    return { start, bend, end, middle: (start + 2 * bend + end) / 4 };
  });
}

/**
 * @param from - where the wind blows from; nothing when nobody knows.
 * @returns where its arrow points, which is where it goes, and where it comes from in words.
 */
function arrowOf(from: number | undefined): { turn: number | undefined; name: string } {
  return from === undefined ? { turn: undefined, name: '' } : { turn: (from + 180) % 360, name: windNameOf(from) };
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
