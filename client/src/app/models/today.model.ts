import type { Agenda } from './agenda.model';
import type { DayLine } from './day-line.model';
import type { DayTile } from './day-tile.type';
import type { HighLow } from './high-low.model';
import type { HouseTile } from './house-page.model';
import type { NavLink } from './nav-link.model';
import type { NewsTile } from './news-page.model';
import type { Sentence } from './report.model';
import type { SoonRow } from './rows.model';
import type { Sky } from './sky.model';
import type { TileWords } from './tile-words.model';
import type { TripsTile } from './trips-page.model';

/** The page of the day at the minute it is, ready to be drawn. */
export interface Today {
  /** The day and the place: `Lunedì 28 dicembre` and `Firenze`. */
  title: readonly string[];
  /** The temperatures of the day; nothing when nobody knows them. */
  highLow: HighLow | undefined;
  /** The minutes since midnight, there. */
  minutes: number;
  line: DayLine | undefined;
  soon: readonly SoonRow[];
  /** The tiles, in order. */
  tiles: readonly DayTile[];
  /** The pages, and the parts of one, that wait for an assistant at home: they have no tile. */
  paused: readonly NavLink[];
  agenda: Agenda;
  /** The tile of the deadlines, and whether each one is done. */
  deadlines: TileWords & { done: readonly boolean[] };
  news: NewsTile;
  trips: TripsTile;
  house: HouseTile;
}

/** What the page of the day says of the moment shown, which can be another hour of the day. */
export interface Moment {
  sky: Sky;
  words: Sentence;
  /** The weather of the hour, under the line of the day: `Adesso 6°, nuvole`, `8°, pioggia alle 14`. */
  reading: string;
}
