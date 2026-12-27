import type { Condition } from './condition.type';
import type { IconName } from './icon-name.type';

/** What comes next, on the page of the day. */
export interface SoonRow {
  id: string;
  /** What it marks: an appointment, or a weather. */
  mark: 'appointment' | Condition;
  /** When it starts; nothing when it takes the whole day. */
  time: string | undefined;
  text: string;
}

/** An hour of weather, as the page lists it. */
export interface HourRow {
  from: number;
  /** The hour, or that it is now. */
  label: string;
  icon: IconName;
  word: string;
  temperature: string;
  /** How likely it is that something falls; nothing when it hardly is. */
  chance: string | undefined;
}

/** A day of weather, as the page lists it. */
export interface DayRow {
  day: string;
  name: string;
  icon: IconName;
  word: string;
  low: string;
  high: string;
  /** Where its temperatures are among those of all the days, in hundredths; nothing when they are not known. */
  range: { from: number; size: number } | undefined;
}

/** A day of the week strip. */
export interface WeekDay {
  day: string;
  /** Its name in three letters, and its number. */
  short: string;
  number: string;
  /** What a screen reader says of it. */
  label: string;
  /** One for each appointment, up to a few. */
  dots: readonly number[];
}

/** An appointment, as a list shows it. */
export interface EventRow {
  id: string;
  /** When it starts; nothing when that is not in the day shown. */
  time: string | undefined;
  title: string;
  /** Until when it is, and where. */
  detail: string;
  isOver: boolean;
}

/** A deadline, as a list shows it. */
export interface DeadlineRow {
  id: number;
  title: string;
  /** How far its day is, and what helps to do it. */
  detail: string;
  isDone: boolean;
}
