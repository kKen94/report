import { CONSTANTS } from '@constants';
import type { WeatherHour, Wind } from '@models';

/**
 * Finds when the wind is strong. A wind begins and ends with an hour of strong gusts, and the weaker ones between two of
 * those are a part of it as long as it does not drop. An hour nobody knows does not say that it has.
 *
 * @param hours - the hours, in order.
 * @returns the winds, in order.
 */
export function windsOf(hours: readonly WeatherHour[]): Wind[] {
  const { STRONG, STILL } = CONSTANTS.WIND;
  const winds: Wind[] = [];
  let wind: Wind | undefined;
  for (const { from, gusts } of hours) {
    if (gusts === null) continue;
    if (gusts < STILL) wind = undefined;
    if (gusts < STRONG) continue;
    const start = from.getTime();
    if (wind === undefined) {
      wind = { from: start, to: start };
      winds.push(wind);
    }
    wind.to = start + CONSTANTS.HOUR_MS;
  }
  return winds;
}

/**
 * @param hours - the hours.
 * @param from - the first moment, in milliseconds since 1970, like `to`.
 * @param to - the last one.
 * @returns the strongest gust between the two, in km/h; 0 when nobody knows any.
 */
export function strongestGust(hours: readonly WeatherHour[], from: number, to: number): number {
  return hours
    .filter(hour => hour.from.getTime() + CONSTANTS.HOUR_MS > from && hour.from.getTime() < to)
    .reduce((most, { gusts }) => Math.max(most, gusts ?? 0), 0);
}

/**
 * Says how strong the wind gets between two moments, as people do: to the ten.
 *
 * @param hours - the hours.
 * @param from - the first moment, in milliseconds since 1970, like `to`.
 * @param to - the last one.
 * @returns the sentence: `Raffiche a 90 all’ora.`; empty when the wind is not a strong one.
 */
export function gustsBetween(hours: readonly WeatherHour[], from: number, to: number): string {
  const { STRONG, ROUNDED_TO } = CONSTANTS.WIND;
  const strongest = strongestGust(hours, from, to);
  return strongest < STRONG ? '' : `Raffiche a ${Math.round(strongest / ROUNDED_TO) * ROUNDED_TO} all’ora.`;
}
