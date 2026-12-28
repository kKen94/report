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

/** A made-up island: its clocks are two hours behind Rome's. */
export const ISLAND: Place = {
  id: 3,
  name: 'Isola',
  area: 'Arcipelago',
  latitude: 38.7,
  longitude: -27.2,
  timeZone: 'Atlantic/Azores',
};

/** A made-up coast: its clocks are nine hours ahead of Rome's, in winter. */
export const COAST: Place = {
  id: 10,
  name: 'Costa',
  area: 'Oceania',
  latitude: -27.5,
  longitude: 153,
  timeZone: 'Australia/Brisbane',
};

/** Two places near the poles, on the clocks of Rome: at the end of December the sun never rises on one, nor sets on the other. */
export const NORTH: Place = { id: 4, name: 'Nord', area: 'Artide', latitude: 78, longitude: 15, timeZone: ROME };
export const SOUTH: Place = { id: 5, name: 'Sud', area: 'Antartide', latitude: -78, longitude: 15, timeZone: ROME };

/** The search of a place before anybody writes in it. */
export const NOTHING_ASKED: Loadable<{ places: Place[] }> = {
  value: undefined,
  answered: false,
  loading: false,
  problem: undefined,
};
