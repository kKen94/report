import type { Agenda } from './agenda.model';
import type { EventRow, StripDay, TickRow } from './rows.model';

/** The page of the agenda at the minute it is, ready to be drawn. */
export interface AgendaPage {
  /** Whether the server has a calendar to read: otherwise the page says how to give it one. */
  isConnected: boolean;
  agenda: Agenda;
  /** The minutes since midnight, in the place of the report. */
  minutes: number;
  week: readonly StripDay[];
  /** The day whose appointments are listed, as `YYYY-MM-DD`, with its name. */
  day: string;
  dayTitle: string;
  events: readonly EventRow[];
  /** What to say instead of the appointments, when there are none. */
  empty: string;
  /**
   * How far to trust the appointments: since when nothing new has come, which calendars have stopped answering, and what
   * the hours to leave at are made of.
   */
  notes: readonly string[];
  deadlines: readonly TickRow[];
  /** What to say instead of the deadlines, when there are none. */
  noDeadlines: string;
}
