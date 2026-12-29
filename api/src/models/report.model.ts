import type { AgendaDay, Calendar } from './appointment.model.ts';
import type { Deadline } from './deadline.model.ts';
import type { House } from './house.model.ts';
import type { News } from './news.model.ts';
import type { Parcel } from './parcel.model.ts';
import type { Place } from './place.model.ts';
import type { ReportTrip } from './trip.model.ts';
import type { Weather } from './weather.model.ts';

/** The report of the day. */
export interface Report {
  writtenAt: Date;
  /** `null` until somebody chooses it. */
  place: Place | null;
  recentPlaces: Place[];
  /** `null` until it is known, or when what is known is about days gone by. */
  weather: Weather | null;
  calendars: Calendar[];
  /** The days with something in them, today included, in order. */
  days: AgendaDay[];
  /** The ones to do and the ones done today, the nearest first. */
  deadlines: Deadline[];
  /** The ones on their way and the ones that arrived today, the nearest first. */
  parcels: Parcel[];
  /** The ones that are not over, the nearest first. */
  trips: ReportTrip[];
  /** `null` when no status page is connected. */
  house: House | null;
  /** `null` when there are no sites to read. */
  news: News | null;
  /** The ids of the stories the person has saved, the last one saved first. */
  savedStories: string[];
  /** Whether an assistant is connected, over MCP: it writes the deadlines, the parcels and the trips. */
  assistant: boolean;
}
