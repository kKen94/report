import type { CONSTANTS } from '@constants';

/** What the sky does. */
export type Condition = (typeof CONSTANTS.WEATHER.CONDITIONS)[number];

/** An hour of weather; `null` for what nobody knows. */
export interface WeatherHour {
  from: Date;
  condition: Condition;
  temperature: number | null;
  /** How it feels, in degrees Celsius. */
  feels: number | null;
  /** How likely it is that something falls, in hundredths. */
  chance: number | null;
  /** How much falls, in millimetres of water, and how high a layer the snow makes, in centimetres. */
  rain: number | null;
  snow: number | null;
  /** How fast the wind blows, in km/h, and where from, in degrees from the north. */
  wind: number | null;
  windFrom: number | null;
  /** The strongest gust, in km/h. */
  gusts: number | null;
  /** How damp the air is, in hundredths. */
  humidity: number | null;
  /** The UV index. */
  uv: number | null;
}

/** The light of a day the sun rises and sets in, as nearly everywhere. */
export interface SunLight {
  daylight: 'sun';
  sunrise: Date;
  sunset: Date;
}

/** The light of a day near the poles, when the sun is up, or down, from midnight to midnight. */
export interface PolarLight {
  daylight: Exclude<(typeof CONSTANTS.WEATHER.DAYLIGHTS)[number], 'sun'>;
  sunrise: null;
  sunset: null;
}

/** A day of weather. */
export type WeatherDay = {
  /** The day there, as `YYYY-MM-DD`. */
  day: string;
  /** The midnight it begins at. */
  from: Date;
  /** Its daytime, in one word. */
  condition: Condition;
  low: number | null;
  high: number | null;
} & (SunLight | PolarLight);

/** The sentence about the sky, from a moment on. */
export interface Headline {
  from: Date;
  /** What happens. */
  lead: string;
  /** What to do about it, or what comes next. */
  rest: string;
}

/** The weather of a place, from today on. */
export interface Weather {
  readAt: Date;
  /** How many weather stations around have put its temperatures right; `null` when none has. */
  stations: number | null;
  /** From the midnight today began at, as far as the forecast goes. */
  hours: WeatherHour[];
  days: WeatherDay[];
  /** When the wind is strong, in those hours. */
  winds: Wind[];
  headlines: Headline[];
}

/** A stretch of hours in which something falls, or the fog stays. */
export interface Spell {
  /** `light` for a light rain; `rain` as soon as an hour of it is a real one. */
  kind: 'storm' | 'snow' | 'rain' | 'light' | 'fog';
  /** In milliseconds since 1970, like `to`, which is out of it. */
  from: number;
  to: number;
  /** Whether it stops for an hour in the middle. */
  broken: boolean;
}

/** A stretch of hours in which the wind is strong, whatever the sky does. */
export interface Wind {
  /** In milliseconds since 1970, like `to`, which is out of it. */
  from: number;
  to: number;
}

/** A wind, as grave as it is from a moment on. */
export interface WindSpell extends Wind {
  /** `gale` while a severe gust of it is still to come that day. */
  kind: 'gale' | 'wind';
}

/** A moment a sentence is written for. */
export interface Moment {
  /** In milliseconds since 1970, like `midnight`. */
  at: number;
  /** The hour the clock shows there. */
  hour: number;
  /** The day it is in. */
  day: WeatherDay;
  /** The midnight that day ends at. */
  midnight: number;
}

/** What a sentence is written from. */
export interface Sky {
  hours: readonly WeatherHour[];
  days: readonly WeatherDay[];
  spells: readonly Spell[];
  winds: readonly WindSpell[];
  timeZone: string;
}
