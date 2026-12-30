import type { DayLine } from './day-line.model';
import type { HighLow } from './high-low.model';
import type { Measure } from './measure.model';
import type { Sentence } from './report.model';
import type { DayRow, HourRow } from './rows.model';
import type { Sky } from './sky.model';

/** The page of the weather at the minute it is, ready to be drawn. */
export interface WeatherPage {
  /** What the weather is of: the name of the place. */
  title: readonly string[];
  line: DayLine | undefined;
  /** A day of hours, from the one it is. */
  hours: readonly HourRow[];
  /** What their numbers of the wind are; nothing when nobody knows them. */
  legend: string | undefined;
  /** The days after today. */
  days: readonly DayRow[];
  /** When it was forecast; nothing when there is no forecast. */
  updated: string | undefined;
  /** How many weather stations around have put its temperatures right; nothing when none has. */
  stations: number | undefined;
}

/** What the page of the weather says of the moment shown, which can be another hour of the day. */
export interface WeatherMoment {
  sky: Sky;
  /** The temperature: `6°`; nothing when nobody knows it. */
  degrees: string | undefined;
  /** The temperatures of its day; nothing when nobody knows them. */
  highLow: HighLow | undefined;
  /** What the sky does, and how it feels. */
  words: Sentence;
  /** The moment, under the line of the day: `Adesso`, `Alle 14`. */
  reading: string;
  /** What the line says to who does not see the page: `8°, pioggia alle 14`. */
  spoken: string;
  measures: readonly Measure[];
}
