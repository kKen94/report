import type { Place } from './place.model.ts';
import type { Weather } from './weather.model.ts';

/** A place to sleep, on a trip. */
export interface Stay {
  name: string;
  /** Its address, or what helps to find it; `null` when nobody has said. */
  where: string | null;
  /** The day it begins, as `YYYY-MM-DD`, and the one it ends: the last night is the one before. */
  from: string;
  to: string;
  /** The last day to cancel it without paying; `null` when it cannot be, or nobody has said. */
  cancelBy: string | null;
  note: string | null;
}

/** A trip. */
export interface Trip {
  id: number;
  /** What the person calls it: a town, a country, a walk. */
  name: string;
  /** Where its hour, its light and its weather are: on a trip of many places, the one they arrive at. */
  place: Place;
  /** As `YYYY-MM-DD`, like the last day, which is a part of the trip. */
  firstDay: string;
  lastDay: string;
  note: string | null;
  /** In the order of their days. */
  stays: Stay[];
}

/** What a new trip holds. */
export type NewTrip = Omit<Trip, 'id'>;

/** A trip as somebody tells it: the place is a number, the one the search gives it. */
export type TripDraft = Omit<NewTrip, 'place'> & { placeId: number };

/** What to change of a trip: what is left out stays as it is. */
export type TripChanges = Partial<TripDraft>;

/** A trip in the report. */
export interface ReportTrip extends Trip {
  /** The weather there; `null` until it is known, and for all but the next trip. */
  weather: Weather | null;
}

/** A place to sleep, as the assistant writes it: what nobody has said is left out. */
export interface AssistantStay extends Pick<Stay, 'name' | 'from' | 'to'> {
  where?: string;
  cancelBy?: string;
  note?: string;
}

/** A trip, as the assistant reads it. */
export interface AssistantTrip extends Pick<Trip, 'id' | 'name' | 'firstDay' | 'lastDay'> {
  /** The place, with where it is. */
  place: string;
  /** The days of the week it begins and ends on, in Italian. */
  firstWeekday: string;
  lastWeekday: string;
  note?: string;
  stays: (AssistantStay & { nights: number })[];
}
