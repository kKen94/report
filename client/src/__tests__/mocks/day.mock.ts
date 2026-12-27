// The samples begin on Monday 28 December 2026, in Rome.

/** The midnight that Monday begins at. */
export const MIDNIGHT = Date.parse('2026-12-27T23:00:00Z');

/** The Monday, as a day. */
export const MONDAY = '2026-12-28';

/** The week from it. */
export const WEEK = [
  MONDAY,
  '2026-12-29',
  '2026-12-30',
  '2026-12-31',
  '2027-01-01',
  '2027-01-02',
  '2027-01-03',
] as const;

/** When the sun rises and sets on each of its days, in hours from midnight: 7:50 and 16:40. */
export const SUNRISE_HOUR = 7 + 50 / 60;
export const SUNSET_HOUR = 16 + 40 / 60;
