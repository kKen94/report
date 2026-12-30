import type { WeatherAnswer } from '@models';

/** What the weather measures in an hour of the samples: a dry one, with some wind from the north-west. */
export const MEASURES = {
  feels: 3,
  chance: 10,
  rain: 0,
  snow: 0,
  wind: 12,
  windFrom: 315,
  gusts: 25,
  humidity: 70,
  uv: 1,
} satisfies Partial<WeatherAnswer['hours'][number]>;
