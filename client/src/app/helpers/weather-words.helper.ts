import { CONSTANTS } from '@constants';
import type { WeatherHour } from '@models';

/**
 * @param from - where a wind blows from, in degrees from the north, clockwise.
 * @returns it in words: `da nord-ovest`.
 */
export function windNameOf(from: number): string {
  const { NORTH, WINDS } = CONSTANTS.WEATHER;
  // The north is at both ends of the degrees.
  return `da ${WINDS[Math.round((from / 360) * (WINDS.length + 1)) - 1] ?? NORTH}`;
}

/**
 * @param index - the UV index.
 * @returns how strong the rays are: `raggi bassi`.
 */
export function raysWordOf(index: number): string {
  const { NO_RAYS, RAYS } = CONSTANTS.WEATHER;
  return RAYS.findLast(({ from }) => index >= from)?.word ?? NO_RAYS;
}

/**
 * @param humidity - how damp the air is, in hundredths.
 * @returns how it feels: `aria umida`.
 */
export function dampWordOf(humidity: number): string {
  const { DRY, DAMP } = CONSTANTS.WEATHER;
  return DAMP.findLast(({ from }) => humidity >= from)?.word ?? DRY;
}

/**
 * Writes how much falls.
 *
 * @param amount - the millimetres of rain, or the centimetres of snow, to the tenth.
 * @returns the number as it is written: `4,2`.
 */
export function amountOf(amount: number): string {
  return String(Math.round(amount * 10) / 10).replace('.', ',');
}

/**
 * Adds up what falls in some hours.
 *
 * @param hours - the hours.
 * @param what - the rain, in millimetres, or the snow, in centimetres.
 * @returns how much it is; nothing when nobody knows it of any of them.
 */
export function totalOf(hours: readonly WeatherHour[], what: 'rain' | 'snow'): number | undefined {
  const known = hours.map(hour => hour[what]).filter(each => each !== undefined);
  return known.length === 0 ? undefined : known.reduce((sum, each) => sum + each, 0);
}
