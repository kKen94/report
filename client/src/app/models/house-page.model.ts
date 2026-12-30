import type { Pause } from './pause.model';
import type { Sentence } from './report.model';
import type { RowSection, TickRow } from './rows.model';
import type { TileWords } from './tile-words.model';
import type { WindowLight } from './window-light.type';

/** The page of home at the minute it is, ready to be drawn: the services there, and what is on its way. */
export interface HousePage {
  words: Sentence;
  /** Why there is nothing in it; nothing when there is something, or somebody can write it. */
  pause: Pause | undefined;
  /** How many windows are lit; nothing when nobody knows. */
  fact: { title: string; text: string } | undefined;
  windows: readonly WindowLight[];
  /** Whether there is a box at the door: a parcel arrives today, or has arrived. */
  hasBox: boolean;
  /** The groups, each with what does not answer; nothing when there are none. */
  services: RowSection | undefined;
  /** When the status page answered. */
  updated: string | undefined;
  /** Where the status page is; nothing when none is connected. */
  address: string | undefined;
  parcels: readonly TickRow[];
  /** What to say instead of the parcels, when there are none. */
  noParcels: string;
}

/** The tile of home, on the page of the day. */
export type HouseTile = TileWords & Pick<HousePage, 'windows' | 'hasBox'>;
