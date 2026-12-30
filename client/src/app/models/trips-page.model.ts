import type { Pause } from './pause.model';
import type { Sentence } from './report.model';
import type { DayRow, RowSection } from './rows.model';
import type { TileWords } from './tile-words.model';

/** The page of the trips at the minute it is, ready to be drawn. */
export interface TripsPage {
  words: Sentence;
  /** Why there are no trips; nothing when somebody can write them, or has. */
  pause: Pause | undefined;
  /** How far the sun is on its way there: 0 as it rises, 1 as it sets; nothing by night. */
  way: number | undefined;
  /** The light of the day here and there; there alone once they are there. */
  lights: readonly LightRow[];
  /** When the weather there was forecast; nothing when it is not known. */
  updated: string | undefined;
  /** How many weather stations around have put its temperatures right: only once they are there. */
  stations: number | undefined;
  /** What to do once there, while the report is still for another place. */
  hint: string | undefined;
  /** The weather of the days of the trip the forecast reaches. */
  days: readonly DayRow[];
  /** What there is to keep at hand; nothing when there is not. */
  note: string | undefined;
  sections: readonly RowSection[];
}

/** The tile of the trips, on the page of the day. */
export interface TripsTile extends TileWords {
  /** How far the sun is on its way there; nothing by night. */
  way: number | undefined;
}

/** The light of a day in a place, along the day from a midnight to the next one. */
export interface LightRow {
  id: number;
  name: string;
  hour: string;
  /** How long the light lasts. */
  length: string;
  /** When the sun rises and sets, for who does not see the bar. */
  label: string;
  /** Where the light is on the bar, in hundredths: none when the sun does not rise, two when it sets after midnight. */
  spells: readonly { from: number; size: number }[];
  /** Where the hour it is falls on it. */
  at: number;
  /** The weather of the hour, and how far its clocks are from here. */
  detail: string;
}
