import { CONSTANTS } from '@constants';
import type { MapPoint } from '@models';

/**
 * @param one - a point of the map.
 * @param two - another one, not far from it.
 * @returns how far they are, in kilometres, as if the earth between them were flat.
 */
export function kilometresBetween(one: MapPoint, two: MapPoint): number {
  const narrower = Math.cos((one.latitude * Math.PI) / 180);
  const degrees = Math.hypot(one.latitude - two.latitude, (one.longitude - two.longitude) * narrower);
  return degrees * CONSTANTS.DEGREE_KM;
}
