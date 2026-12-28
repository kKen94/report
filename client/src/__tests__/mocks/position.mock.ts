import type { Place, Position } from '@models';
import { ROME } from './place.mock';

/** Where a made-up device is: a village next to the made-up town. */
export const POSITION: Position = { latitude: 43.794_61, longitude: 11.204_99 };

/** How the browser says it. */
export const FOUND = { coords: { ...POSITION, accuracy: 35 }, timestamp: 0 };

/** The place the api makes of it: its number is below zero. */
export const HERE: Place = {
  id: -481_676_500,
  name: 'Borgo Alto',
  latitude: 43.79,
  longitude: 11.2,
  timeZone: ROME,
};
