import type { Condition } from './condition.type';
import type { IconName } from './icon-name.type';
import type { NavLink } from './nav-link.model';
import type { WindowLight } from './window-light.type';

/** What comes next, on the page of the day. */
export interface SoonRow {
  id: string;
  /** What it marks: an appointment, the hour to leave for it, the wind or a weather. */
  mark: 'appointment' | 'departure' | 'wind' | Condition;
  /** When it starts; nothing when it takes the whole day, or it is now. */
  time: string | undefined;
  text: string;
  /** The page that has the rest of it. */
  page: NavLink;
}

/** An hour of weather, as a list shows it. */
export interface HourRow {
  from: number;
  /** The hour, or that it is now. */
  label: string;
  icon: IconName;
  word: string;
  temperature: string;
  /** Its piece of the line of the temperatures; nothing when one of them is not known. */
  curve: CurvePiece | undefined;
  /** How likely it is that something falls; nothing when it hardly is. */
  chance: string | undefined;
  /** How tall the bar of what falls is, in hundredths; nothing when nothing does. */
  wet: number | undefined;
  /** How fast the wind blows, and where its arrow points, in degrees from the top; nothing when nobody knows. */
  wind: { speed: number; turn: number | undefined; name: string } | undefined;
  /** The strongest gust, in kilometres an hour; nothing when the wind is not strong. */
  gusts: number | undefined;
}

/** A piece of a curve, in hundredths from the top of its box: where it begins, what bends it, and where it ends. */
export interface CurvePiece {
  start: number;
  bend: number;
  end: number;
  /** Where it is in the middle of the box. */
  middle: number;
}

/** A day of weather, as a list shows it. */
export interface DayRow {
  day: string;
  name: string;
  icon: IconName;
  word: string;
  low: string;
  high: string;
  /** Where its temperatures are among those of all the days, in hundredths; nothing when they are not known. */
  range: { from: number; size: number } | undefined;
  /** Its hours, and what there is to know of it, for who opens it; no hours when the forecast has none. */
  hours: readonly HourRow[];
  /** The hour the sun rises in, by when it begins, which its list opens on; nothing on a day without a sunrise. */
  morning: number | undefined;
  facts: readonly InfoRow[];
}

/** A day of a strip of days, to choose one from. */
export interface StripDay {
  day: string;
  /** Its name in three letters, and its number. */
  short: string;
  number: string;
  /** What a screen reader says of it. */
  label: string;
  /** One for each appointment, up to a few; nothing where there are none to count. */
  dots?: readonly number[];
}

/** An appointment, as a list shows it. */
export interface EventRow {
  id: string;
  /** When it starts; nothing when that is not in the day shown. */
  time: string | undefined;
  title: string;
  /** Until when it is, and where. */
  detail: string;
  /** When to leave for it, and how long it takes; nothing when nobody knows, or it has begun. */
  departure: string | undefined;
  isOver: boolean;
}

/** Something the person ticks, as a list shows it: a deadline once it is done, a parcel once it has arrived. */
export interface TickRow {
  id: number;
  title: string;
  /** How far its day is, and what helps. */
  detail: string;
  isTicked: boolean;
  /** How far a parcel has come: a step after the other, whether it has made it. Nothing for what does not travel. */
  road?: readonly boolean[] | undefined;
}

/** A part of a page with a title, and a line for each thing it lists. */
export interface RowSection {
  id: string;
  title: string;
  rows: readonly InfoRow[];
}

/** A thing, with its drawing and what there is to know of it. */
export interface InfoRow {
  id: string;
  icon: IconName;
  /** How the drawing is, when it is a window of the house. */
  light?: WindowLight | undefined;
  title: string;
  detail: string;
}
