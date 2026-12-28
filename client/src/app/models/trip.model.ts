import type { Place } from './place.type';
import type { Weather } from './report.model';
import type { Stay } from './stay.type';

/** Until when a stay can be cancelled without paying. */
export interface FreeUntil {
  /** How many days there are to its last day, by the calendar here. */
  days: number;
  /** The moment that day ends there. */
  end: number;
  /** When that is, after «fino»: `a domani`, `a oggi alle 15`, `al 1° febbraio`. */
  words: string;
}

/** A trip, as the pages read it. */
export interface Trip {
  id: number;
  name: string;
  /** The place they arrive at: its hour, its light and its weather are the ones of the trip. */
  place: Place;
  /** As `YYYY-MM-DD`, like the last day, which is a part of the trip. */
  firstDay: string;
  lastDay: string;
  note: string | undefined;
  /** In the order of their days. */
  stays: readonly Stay[];
  /** The weather there: of the next trip only, once it is known. */
  weather: Weather | undefined;
}
