import type { Sentence } from './report.model';
import type { InfoRow } from './rows.model';

/** Why a page is not in use yet, what it waits for, and what there will be. */
export interface Pause {
  /** The sentence at the top of the page. */
  words: Sentence;
  why: string;
  awaited: readonly InfoRow[];
  promised: readonly InfoRow[];
}
