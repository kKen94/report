import type { Agenda } from './agenda.model';
import type { DayLine } from './day-line.model';
import type { HouseTile } from './house-page.model';
import type { KitchenTile } from './kitchen-page.model';
import type { NewsTile } from './news-page.model';
import type { Sentence } from './report.model';
import type { DayRow, HourRow, SoonRow } from './rows.model';
import type { Sky } from './sky.model';
import type { TripsTile } from './trips-page.model';

/** The page of the day at the minute it is, ready to be drawn. */
export interface Today {
  /** The day and the place: `Lunedì 28 dicembre, Firenze`. */
  title: string;
  /** The minutes since midnight, there. */
  minutes: number;
  line: DayLine | undefined;
  soon: readonly SoonRow[];
  agenda: Agenda;
  /** The line on the tile of the deadlines, and whether each one is done. */
  deadlines: { line: string; done: readonly boolean[] };
  news: NewsTile;
  trips: TripsTile;
  house: HouseTile;
  kitchen: KitchenTile;
  hours: readonly HourRow[];
  days: readonly DayRow[];
  /** When the weather was forecast; nothing when there is none. */
  updated: string | undefined;
  /** How many weather stations around have put its temperatures right; nothing when none has. */
  stations: number | undefined;
}

/** What the page of the day says of the moment shown, which can be another hour of the day. */
export interface Moment {
  sky: Sky;
  words: Sentence;
  /** The weather of the hour, under the line of the day: `Adesso 6°, nuvole`, `8°, pioggia alle 14`. */
  reading: string;
}
