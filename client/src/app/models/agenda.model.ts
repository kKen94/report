import type { Sentence } from './report.model';

/** How the day goes on from a moment: the free time, and what comes next. */
export interface Agenda {
  /** The title of its page. */
  words: Sentence;
  /** The line on its tile. */
  line: string;
  /** The next appointment, or the one going on, with where it is. */
  fact: { title: string; text: string } | undefined;
  /** The slice of a twelve-hour dial from now to the next change, in hundredths. */
  slice: number;
}
