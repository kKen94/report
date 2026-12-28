import type { Departure } from './departure.model.ts';

/** An appointment with its hours. */
interface TimedAppointment {
  allDay: false;
  start: Date;
  /** Never before the start; the same when it says no length. */
  end: Date;
  /** When to leave for it; left out when nobody knows, as in what a calendar says. */
  departure?: Departure;
}

/** An appointment of whole days, the same everywhere: a day has no time zone. */
interface DayAppointment {
  allDay: true;
  /** The first day, as `YYYY-MM-DD`. */
  firstDay: string;
  /** The last day, which it takes too. */
  lastDay: string;
}

/** An appointment, or one of the times a repeated one happens. */
export type Appointment = {
  /** Its own in its calendar, for each time it happens. */
  id: string;
  title: string;
  /** `null` when the calendar does not say. */
  where: string | null;
} & (TimedAppointment | DayAppointment);

/** What a calendar's file says. */
export interface CalendarContent {
  /** The name it gives itself, if it does. */
  name: string | null;
  appointments: Appointment[];
}

/** The days to look for appointments in: `from` is in it, `to` is not. Both begin at midnight in `timeZone`. */
export interface AgendaWindow {
  from: string;
  to: string;
  /** Where the days are, and the hours that name no place. */
  timeZone: string;
}

/** A calendar, as it was the last time it answered. */
export interface Calendar {
  /** What tells it from the others: made from its address, which it does not give away. */
  key: string;
  name: string | null;
  /** `null` until it has answered once. */
  readAt: Date | null;
}

/** A day with its appointments. */
export interface AgendaDay {
  day: string;
  /** The ones of whole days, then the others as they start. */
  appointments: Appointment[];
}
