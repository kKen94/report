import type { Correction } from './station.model.ts';

/** What a moment of a forecast says of the sky; `null` for what the forecast leaves out. */
export interface ForecastMoment {
  /** The moment, in seconds since 1970, as Open-Meteo gives it. */
  at: number;
  /** The WMO code. For what falls it is about the hour before the moment, otherwise about the moment itself. */
  code: number | null;
  /** How much of the sky the clouds cover, in hundredths. */
  clouds: number | null;
  /** In degrees Celsius. */
  temperature: number | null;
}

/** An hour of a forecast. */
export interface ForecastHour extends ForecastMoment {
  /** How likely it is that something fell in the hour before, in hundredths. */
  chance: number | null;
  /** The strongest gust in the hour before, in km/h; none in a forecast that an older release has saved. */
  gusts?: number | null;
}

/** A day of a forecast. */
export interface ForecastDay {
  /**
   * The midnight it begins at, in seconds since 1970, by the clock of the moment the forecast was asked: for a day past
   * a clock change it is an hour before the midnight there, or an hour after.
   */
  at: number;
  low: number | null;
  high: number | null;
  sunrise: number | null;
  sunset: number | null;
  /** How long the sun is up, in seconds: 0 when it never rises, 86 400 when it never sets. */
  daylight: number | null;
}

/** What Open-Meteo forecasts for a place, in its own numbers: the words are made from them at every reading. */
export interface Forecast {
  current: ForecastMoment;
  hours: ForecastHour[];
  days: ForecastDay[];
}

/** The last forecast of a place. */
export interface SavedForecast {
  readAt: Date;
  /** As it came: the correction, when the stations around have given one, is put on it at every reading. */
  forecast: Forecast & { correction?: Correction };
}
