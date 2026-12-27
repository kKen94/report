import type { AgendaWindow } from '@models';
import { ROME } from './place.mock.ts';

// The samples begin on Monday 4 January 2027, in Rome.

/** The midnight that Monday begins at. */
export const MIDNIGHT = Date.parse('2027-01-03T23:00:00Z');

/** The Monday, as a day. */
export const MONDAY = '2027-01-04';

/** The week from it. */
export const WEEK: AgendaWindow = { from: MONDAY, to: '2027-01-11', timeZone: ROME };

/** The three weeks from it. */
export const THREE_WEEKS: AgendaWindow = { from: MONDAY, to: '2027-01-25', timeZone: ROME };
