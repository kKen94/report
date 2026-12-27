import type { Agenda } from './agenda.model';
import type { DeadlineRow, EventRow, WeekDay } from './rows.model';

/** The page of the agenda at the minute it is, ready to be drawn. */
export interface AgendaPage {
  agenda: Agenda;
  /** The minutes since midnight, in the place of the report. */
  minutes: number;
  week: readonly WeekDay[];
  /** The day whose appointments are listed, as `YYYY-MM-DD`, with its name. */
  day: string;
  dayTitle: string;
  events: readonly EventRow[];
  /** What to say instead of the appointments, when there are none. */
  empty: string;
  /** How far to trust the appointments: since when nothing new has come, and which calendars have stopped answering. */
  notes: readonly string[];
  deadlines: readonly DeadlineRow[];
}
