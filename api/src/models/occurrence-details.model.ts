import type ICAL from 'ical.js';

/** One of the times a repeated appointment happens, as the calendar reader gives it: its own types lose the shape. */
export interface OccurrenceDetails {
  /** The appointment itself or, for a time that was changed, the change. */
  item: ICAL.Event;
  startDate: ICAL.Time;
  endDate: ICAL.Time;
}
