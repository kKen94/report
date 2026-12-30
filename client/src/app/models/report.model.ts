import type { Condition } from './condition.type';
import type { Deadline } from './deadline.type';
import type { House } from './house.model';
import type { News } from './news.model';
import type { Parcel } from './parcel.type';
import type { Place } from './place.type';
import type { Trip } from './trip.model';

/**
 * The report of the day, as the pages read it: the api's own, with every moment as a number, the milliseconds since
 * 1970, which can be compared. What is not known is `undefined`, never a zero.
 */
export interface Report {
  writtenAt: number;
  place: Place | undefined;
  recentPlaces: readonly Place[];
  weather: Weather | undefined;
  calendars: readonly Calendar[];
  days: readonly AgendaDay[];
  deadlines: readonly Deadline[];
  /** The ones on their way and the ones that arrived today, the nearest first. */
  parcels: readonly Parcel[];
  /** The ones that were not over when it was written, the nearest first. */
  trips: readonly Trip[];
  /** The services at home; nothing when no status page is connected. */
  house: House | undefined;
  /** The news of the day; nothing when there are no sites to read. */
  news: News | undefined;
  /** The stories the person has saved, by their ids. */
  savedStories: readonly string[];
  /** Whether an assistant is connected, which writes the deadlines, the parcels and the trips. */
  hasAssistant: boolean;
}

/** The weather of the place. */
export interface Weather {
  /** When it was forecast. */
  readAt: number;
  /** How many weather stations around have put its temperatures right; nothing when none has. */
  stations: number | undefined;
  hours: readonly WeatherHour[];
  days: readonly WeatherDay[];
  /** When the wind is strong, in order. */
  winds: readonly Wind[];
  /** The sentences of the day, in order. */
  headlines: readonly Headline[];
}

/** An hour of weather, from its beginning to the next one. */
export interface WeatherHour {
  from: number;
  condition: Condition;
  temperature: number | undefined;
  /** How it feels, in degrees: the wind, the damp and the sun change it. */
  feels: number | undefined;
  /** How likely it is that something falls, in hundredths. */
  chance: number | undefined;
  /** How much falls, in millimetres of water, and how high a layer the snow makes, in centimetres. */
  rain: number | undefined;
  snow: number | undefined;
  /** How fast the wind blows, in kilometres an hour, and where from, in degrees from the north. */
  wind: number | undefined;
  windFrom: number | undefined;
  /** The strongest gust, in kilometres an hour. */
  gusts: number | undefined;
  /** How damp the air is, in hundredths. */
  humidity: number | undefined;
  /** How strong the sun is: the UV index. */
  uv: number | undefined;
}

/** A stretch of hours in which the wind is strong. */
interface Wind {
  from: number;
  to: number;
}

/** A day of weather, from the midnight it begins at. */
export interface WeatherDay {
  /** The day, as `YYYY-MM-DD`. */
  day: string;
  from: number;
  condition: Condition;
  low: number | undefined;
  high: number | undefined;
  sun: SunHours;
}

/**
 * When the sun rises and sets on a day, and how long the twilight lasts before the one and after the other, in
 * milliseconds; `always` or `never` up, on some days near the poles.
 */
export type SunHours = { rise: number; set: number; twilight: number } | 'always' | 'never';

/** A sentence in two parts: the first says how things are, the second what to do. */
export interface Sentence {
  lead: string;
  rest: string;
}

/** A sentence of the day, good from a moment to the next one. */
interface Headline extends Sentence {
  from: number;
}

/** A calendar the appointments come from. */
interface Calendar {
  name: string | undefined;
  /** When it last answered; nothing until it has. */
  readAt: number | undefined;
}

/** A day with its appointments. */
interface AgendaDay {
  day: string;
  appointments: readonly Appointment[];
}

/** An appointment, in one of its days. */
export interface Appointment {
  id: string;
  title: string;
  where: string | undefined;
  /** When it starts and ends; nothing when it takes the whole day. */
  time: { start: number; end: number } | undefined;
  /** When to leave for it, and the minutes it takes by car; nothing when nobody knows. */
  departure: { at: number; minutes: number } | undefined;
}
