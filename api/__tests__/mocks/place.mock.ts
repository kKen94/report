import type { Place } from '@models';

/** The zone of the made-up places. */
export const ROME = 'Europe/Rome';

/** A made-up town. */
export const TOWN: Place = {
  id: 1,
  name: 'Borgo',
  area: 'Provincia, Italia',
  latitude: 43.8,
  longitude: 11.25,
  timeZone: ROME,
};

/** Another place, next to it. */
export const CITY: Place = { ...TOWN, id: 2, name: 'Città' };
