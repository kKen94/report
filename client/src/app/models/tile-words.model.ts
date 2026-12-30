import type { Sentence } from './report.model';

/** What a tile of the day says: the main thing there is to know of its page. */
export interface TileWords {
  words: Sentence;
  /** What goes with it, a line each: one or two, or none. */
  details: readonly string[];
}
