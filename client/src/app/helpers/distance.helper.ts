import { CONSTANTS } from '@constants';
import type { Position } from '@models';

/**
 * @param one - a point of the map.
 * @param two - another one, not far from it.
 * @returns how far they are from each other, in kilometres.
 */
export function kilometresBetween(one: Position, two: Position): number {
  const north = two.latitude - one.latitude;
  const east = (two.longitude - one.longitude) * Math.cos((one.latitude * Math.PI) / 180);
  return Math.hypot(north, east) * CONSTANTS.DEGREE_KM;
}
