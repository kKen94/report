import type { Place } from '@models';

/** Real sunrises and sunsets, as Open-Meteo gives them for the year 2025: some are next to the date line, or far north. */
export const SUN_DAYS: readonly [day: string, latitude: number, longitude: number, timeZone: string, sun: string[]][] =
  [
    ['2025-06-21', 38.72, -9.13, 'Europe/Lisbon', ['2025-06-21T05:12Z', '2025-06-21T20:04Z']],
    ['2025-12-21', 38.72, -9.13, 'Europe/Lisbon', ['2025-12-21T07:51Z', '2025-12-21T17:18Z']],
    ['2025-12-21', 59.91, 10.75, 'Europe/Oslo', ['2025-12-21T09:17+01:00', '2025-12-21T15:12+01:00']],
    ['2025-03-20', -0.23, -78.52, 'America/Guayaquil', ['2025-03-20T06:17-05:00', '2025-03-20T18:24-05:00']],
    ['2025-06-21', 21.31, -157.86, 'Pacific/Honolulu', ['2025-06-21T05:50-10:00', '2025-06-21T19:16-10:00']],
    ['2025-12-21', 1.87, -157.4, 'Pacific/Kiritimati', ['2025-12-21T06:26+14:00', '2025-12-21T18:27+14:00']],
    ['2025-12-21', -36.85, 174.76, 'Pacific/Auckland', ['2025-12-21T05:57+13:00', '2025-12-21T20:39+13:00']],
  ];

/** How many minutes the twilight lasts, as the U.S. Naval Observatory gives it: the further from the equator, the longer. */
export const TWILIGHTS: readonly [
  day: string,
  latitude: number,
  longitude: number,
  timeZone: string,
  minutes: number,
][] = [
  ['2025-03-20', -0.23, -78.52, 'America/Guayaquil', 20.5],
  ['2025-12-21', 38.72, -9.13, 'Europe/Lisbon', 30],
  ['2025-06-21', 38.72, -9.13, 'Europe/Lisbon', 32],
  ['2025-12-21', -36.85, 174.76, 'Pacific/Auckland', 30.5],
  ['2025-12-21', 59.91, 10.75, 'Europe/Oslo', 57.5],
  ['2025-01-15', 65.01, 25.47, 'Europe/Helsinki', 72],
  ['2025-06-05', 60.39, 5.32, 'Europe/Oslo', 97],
];

/** A place on the arctic circle: on the last day of May its sun sets after midnight. */
export const LATE_SUNSET: Place = {
  id: 6,
  name: 'Fiordo',
  area: 'Artide',
  latitude: 66,
  longitude: 13,
  timeZone: 'Europe/Oslo',
};
