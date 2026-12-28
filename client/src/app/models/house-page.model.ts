import type { Sentence } from './report.model';
import type { RowSection } from './rows.model';
import type { WindowLight } from './window-light.type';

/** The page of the services at home at the minute it is, ready to be drawn. */
export interface HousePage {
  words: Sentence;
  /** How many windows are lit; nothing when nobody knows. */
  fact: { title: string; text: string } | undefined;
  windows: readonly WindowLight[];
  /** The groups, each with what does not answer; nothing when there are none. */
  services: RowSection | undefined;
  /** When the status page answered. */
  updated: string | undefined;
  /** Where the status page is; nothing when none is connected. */
  address: string | undefined;
}

/** The tile of the services at home, on the page of the day. */
export interface HouseTile {
  line: string;
  windows: readonly WindowLight[];
}
