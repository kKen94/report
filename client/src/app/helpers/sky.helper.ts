import { CONSTANTS } from '@constants';
import type { Light, Sky, SunHours, Weather, WeatherDay } from '@models';

/**
 * @param weather - the weather; nothing when it is not known.
 * @param instant - a moment.
 * @returns the day of weather it is in; nothing when the forecast does not reach it.
 */
export function weatherDayAt(weather: Weather | undefined, instant: number): WeatherDay | undefined {
  const day = weather?.days.findLast(({ from }) => from <= instant);
  return day && instant < day.from + CONSTANTS.DAY_MS + CONSTANTS.HOUR_MS ? day : undefined;
}

/**
 * Says how the sky is at a moment: what it does, the light, where the sun or the moon is, and the colours that follow.
 *
 * @param weather - the weather; nothing when it is not known.
 * @param instant - the moment.
 * @returns the sky: an empty one, by day, for a moment nobody knows.
 */
export function skyAt(weather: Weather | undefined, instant: number): Sky {
  const { OPEN_HUES, COVERED_HUES, CHROMA } = CONSTANTS.SKY;
  const day = weatherDayAt(weather, instant);
  const hour = weather?.hours.findLast(({ from }) => from <= instant && instant < from + CONSTANTS.HOUR_MS);
  // A report read days later without a network still knows how each day was going to be.
  const condition = hour?.condition ?? day?.condition;
  const sun = day && sunAt(day.sun, instant);
  const light = sun ? lightAt(sun, instant) : 'day';
  const isOpen = condition === undefined || CONSTANTS.CONDITIONS[condition].cover === 'open';
  return {
    condition,
    light,
    way: day && sun ? wayAt({ from: day.from, sun }, instant) : 0.5,
    hue: (isOpen ? OPEN_HUES : COVERED_HUES)[light],
    chroma: condition === undefined ? 1 : CHROMA[condition],
    night: light === 'night',
  };
}

/**
 * In a summer far north an evening goes on after midnight: until it is over its sun is the one of the day before, which
 * keeps about the same hours.
 *
 * @param sun - when the sun rises and sets on the day of the moment.
 * @param instant - the moment.
 * @returns when the sun it has rises and sets.
 */
function sunAt(sun: SunHours, instant: number): SunHours {
  if (typeof sun === 'string') return sun;
  const set = sun.set - CONSTANTS.DAY_MS;
  return instant <= set + sun.twilight ? { ...sun, rise: sun.rise - CONSTANTS.DAY_MS, set } : sun;
}

/**
 * @param sun - when the sun rises and sets on the day of the moment.
 * @param instant - the moment.
 * @returns the light there is.
 */
export function lightAt(sun: SunHours, instant: number): Light {
  const { GOLDEN_MS } = CONSTANTS.SKY;
  if (sun === 'always') return 'day';
  if (sun === 'never') return 'night';
  if (instant < sun.rise - sun.twilight || instant > sun.set + sun.twilight) return 'night';
  if (instant <= sun.rise + GOLDEN_MS) return 'dawn';
  return instant >= sun.set - GOLDEN_MS ? 'dusk' : 'day';
}

/**
 * @param day - the day of the moment.
 * @param instant - the moment.
 * @returns how far the sun is between its two ends, from 0 to 1; by night, the moon between the same two.
 */
export function wayAt({ from, sun }: Pick<WeatherDay, 'from' | 'sun'>, instant: number): number {
  // Up, or down, all day: it goes around, highest in the middle of the day.
  if (typeof sun === 'string') return Math.min(1, (instant - from) / CONSTANTS.DAY_MS);
  const { rise, set, twilight } = sun;
  if (instant >= rise - twilight && instant <= set + twilight) {
    return Math.min(1, Math.max(0, (instant - rise) / (set - rise)));
  }
  const night = CONSTANTS.DAY_MS - (set - rise);
  const since = instant > set ? instant - set : instant - rise + night;
  return Math.min(1, Math.max(0, since / night));
}
