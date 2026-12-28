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

/** A made-up coast, far from them: its clocks are nine hours ahead of Rome's, in winter. */
export const COAST: Place = {
  id: 9,
  name: 'Costa',
  area: 'Oceania',
  latitude: -27.5,
  longitude: 153,
  timeZone: 'Australia/Brisbane',
};

/** A made-up island, far from them: its clocks are two hours behind Rome's. */
export const ISLAND: Place = {
  id: 3,
  name: 'Isola',
  area: 'Arcipelago',
  latitude: 38.7,
  longitude: -27.2,
  timeZone: 'Atlantic/Azores',
};
