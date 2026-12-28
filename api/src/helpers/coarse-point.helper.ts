import { CONSTANTS } from '@constants';
import type { MapPoint } from '@models';

/**
 * @param point - a point of the map.
 * @returns about the same one: as near as a forecast needs, and not so near as to say in which house somebody is.
 */
export function coarsePointOf({ latitude, longitude }: MapPoint): MapPoint {
  const { PER_DEGREE } = CONSTANTS.PLACES.HERE;
  return {
    latitude: Math.round(latitude * PER_DEGREE) / PER_DEGREE,
    longitude: Math.round(longitude * PER_DEGREE) / PER_DEGREE,
  };
}

/**
 * Gives a point a number of its own, as GeoNames does with the places: the forecast that comes late for the point the
 * person has just left is not taken for the one of the next.
 *
 * @param point - the point, as {@link coarsePointOf} gives it.
 * @returns the number, which is below zero: the ones of GeoNames are above.
 */
export function pointIdOf({ latitude, longitude }: MapPoint): number {
  const { PER_DEGREE } = CONSTANTS.PLACES.HERE;
  const row = Math.round((latitude + 90) * PER_DEGREE);
  const column = Math.round((longitude + 180) * PER_DEGREE);
  return -1 - row * (360 * PER_DEGREE + 1) - column;
}
