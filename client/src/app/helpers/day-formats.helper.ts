import { CONSTANTS } from '@constants';

/**
 * How the parts of a day are written: `lunedì`, `lun`, `gennaio`. A day is read at noon UTC, which is the same day in
 * every time zone, and written in UTC: no zone is involved.
 */
export const DAY_FORMATS = {
  weekday: new Intl.DateTimeFormat(CONSTANTS.LOCALE, { timeZone: 'UTC', weekday: 'long' }),
  shortWeekday: new Intl.DateTimeFormat(CONSTANTS.LOCALE, { timeZone: 'UTC', weekday: 'short' }),
  month: new Intl.DateTimeFormat(CONSTANTS.LOCALE, { timeZone: 'UTC', month: 'long' }),
} as const;
