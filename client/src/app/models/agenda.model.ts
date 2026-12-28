import type { Appointment, Sentence } from './report.model';

/** The next appointment that has an hour, with its day and its time. */
export interface NextAppointment {
  appointment: Appointment;
  /** The day, as `YYYY-MM-DD`. */
  day: string;
  time: { start: number; end: number };
}

/** How the day goes on from a moment: the free time, and what comes next. */
export interface Agenda {
  /** The title of its page. */
  words: Sentence;
  /** The line on its tile. */
  line: string;
  /** The next appointment, or the one going on, with where it is and how long it takes to get there. */
  fact: { title: string; text: string } | undefined;
  /** The slice of a twelve-hour dial from now to the next change, in hundredths. */
  slice: number;
}
