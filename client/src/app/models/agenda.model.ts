import type { Appointment } from './report.model';
import type { TileWords } from './tile-words.model';

/** The next appointment that has an hour, with its day and its time. */
export interface NextAppointment {
  appointment: Appointment;
  /** The day, as `YYYY-MM-DD`. */
  day: string;
  time: { start: number; end: number };
}

/** How the day goes on from a moment: the free time, what comes next, and what its tile adds. */
export interface Agenda extends TileWords {
  /** The next appointment, or the one going on, with where it is and how long it takes to get there. */
  fact: { title: string; text: string } | undefined;
  /** The slice of a twelve-hour dial from now to the next change, in hundredths. */
  slice: number;
}
