import type { Loadable, Place } from '@models';

/** The zone of the made-up town. */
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

/** A place far from it, eight hours ahead. */
export const TOKYO: Place = {
  id: 9,
  name: 'Tokyo',
  area: 'Giappone',
  latitude: 35.7,
  longitude: 139.7,
  timeZone: 'Asia/Tokyo',
};

/** The search of a place before anybody writes in it. */
export const NOTHING_ASKED: Loadable<{ places: Place[] }> = {
  value: undefined,
  answered: false,
  loading: false,
  problem: undefined,
};
