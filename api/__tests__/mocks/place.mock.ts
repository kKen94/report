import type { MapPoint, Place } from '@models';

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

/** Where a device says it is, between them: to the metre, as only the device knows. */
export const POSITION: MapPoint = { latitude: 43.794_61, longitude: 11.204_99 };

/** That point as the report keeps it, to about a kilometre: its number is below zero. */
export const HERE: Place = {
  id: -481_676_500,
  name: 'Borgo Alto',
  area: null,
  latitude: 43.79,
  longitude: 11.2,
  timeZone: ROME,
};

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
