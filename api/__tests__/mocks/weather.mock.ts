import type { ForecastHour, WeatherHour } from '@models';

/** What an hour of the sample weather has, besides its moment and its sky. */
export const MEASURES: Omit<WeatherHour, 'from' | 'condition'> = {
  temperature: 8,
  feels: 6,
  chance: 0,
  rain: 0,
  snow: 0,
  wind: 5,
  windFrom: 270,
  gusts: 10,
  humidity: 70,
  uv: 1,
};

/** The same of an hour nobody knows anything of. */
export const NO_MEASURES: Omit<WeatherHour, 'from' | 'condition'> = {
  temperature: null,
  feels: null,
  chance: null,
  rain: null,
  snow: null,
  wind: null,
  windFrom: null,
  gusts: null,
  humidity: null,
  uv: null,
};

/** The hour of the forecast that becomes it: dry, clear, and not yet rounded. */
export const FORECAST_MEASURES: Omit<ForecastHour, 'at'> = {
  code: 0,
  clouds: 0,
  temperature: 8.4,
  feels: 6.4,
  humidity: 70,
  wind: 5.4,
  windFrom: 270,
  chance: 0,
  rain: 0,
  snow: 0,
  gusts: 10.4,
  uv: 1.2,
};

/** What an hour had in the forecasts that the first releases saved. */
export const OLD_MEASURES: Omit<ForecastHour, 'at'> = { code: 0, clouds: 0, temperature: 8.4, chance: 0 };
