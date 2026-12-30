import { CONSTANTS } from '@constants';
import type {
  Condition,
  Forecast,
  ForecastDay,
  ForecastHour,
  Headline,
  PolarLight,
  Weather,
  WeatherDay,
  WeatherHour,
} from '@models';
import { MIDNIGHT } from '../mocks/day.mock.ts';
import { FORECAST_MEASURES, MEASURES } from '../mocks/weather.mock.ts';

/**
 * @param hours - how many hours after the first midnight.
 * @returns that moment.
 */
export function at(hours: number): Date {
  return new Date(MIDNIGHT + hours * CONSTANTS.HOUR_MS);
}

/**
 * @param spec - a condition and for how many hours it lasts, in order.
 * @param changes - what every hour has that is not the usual.
 * @returns 72 hours from the first midnight; the last condition fills the ones left.
 */
export function hoursOf(spec: readonly [Condition, number][], changes: Partial<WeatherHour> = {}): WeatherHour[] {
  const conditions = spec.flatMap(([condition, count]) => Array.from({ length: count }, () => condition));
  const last = spec.at(-1)?.[0] ?? 'cloud';
  return Array.from({ length: 72 }, (_, index) => ({
    from: at(index),
    condition: conditions[index] ?? last,
    ...MEASURES,
    ...changes,
  }));
}

/**
 * @param hours - some hours.
 * @param gusts - from which hour of them to which one, and how strong the gusts are in the meantime.
 * @returns the hours, with those gusts.
 */
export function withGusts(
  hours: readonly WeatherHour[],
  gusts: readonly [from: number, to: number, gusts: number][],
): WeatherHour[] {
  return hours.map((hour, index) => ({
    ...hour,
    gusts: gusts.find(([from, to]) => from <= index && index < to)?.[2] ?? hour.gusts,
  }));
}

/**
 * @param conditions - the word for each day.
 * @param changes - what every day has that is not the usual: its high, or a light near the poles.
 * @returns the days from the first one, with the sun from 7:45 to 16:45.
 */
export function daysOf(
  conditions: readonly Condition[],
  changes: Partial<Pick<WeatherDay, 'high'>> | PolarLight = {},
): WeatherDay[] {
  return conditions.map((condition, index) => ({
    day: `2027-01-0${4 + index}`,
    from: at(24 * index),
    condition,
    low: 2,
    high: 9,
    daylight: 'sun',
    sunrise: at(24 * index + 7.75),
    sunset: at(24 * index + 16.75),
    ...changes,
  }));
}

/**
 * @param changes - what is not the usual: a clear sky for three days.
 * @returns the weather of the sample town.
 */
export function sampleWeather(changes: Partial<Weather> = {}): Weather {
  const headlines: Headline[] = [{ from: at(0), lead: 'Sole fino alle 16:45.', rest: 'Serve la giacca.' }];
  return {
    readAt: at(9),
    stations: null,
    hours: hoursOf([['clear', 72]]),
    days: daysOf(['clear', 'clear', 'clear']),
    winds: [],
    headlines,
    ...changes,
  };
}

/**
 * A forecast as Open-Meteo's becomes: dry and clear, with the parts a spec changes.
 *
 * @param change - changes an hour, given its place from the first midnight.
 * @param changeDay - changes a day, given its place.
 * @returns 7 days of it, and the reading of nine in the morning of the first.
 */
export function sampleForecast(
  change: (index: number) => Partial<ForecastHour> = (): Partial<ForecastHour> => ({}),
  changeDay: (index: number) => Partial<ForecastDay> = (): Partial<ForecastDay> => ({}),
): Forecast {
  const seconds = (hours: number): number => at(hours).getTime() / CONSTANTS.SECOND_MS;
  return {
    current: {
      at: seconds(9.25),
      code: 0,
      clouds: 0,
      temperature: 4.6,
      feels: 2.4,
      humidity: 81,
      wind: 9.4,
      windFrom: 305,
    },
    hours: Array.from({ length: 168 }, (_, index) => ({
      at: seconds(index),
      ...FORECAST_MEASURES,
      ...change(index),
    })),
    days: Array.from({ length: 7 }, (_, index) => ({
      at: seconds(24 * index),
      low: 1.5,
      high: 9.4,
      sunrise: seconds(24 * index + 7.75),
      sunset: seconds(24 * index + 16.75),
      daylight: 32_400,
      ...changeDay(index),
    })),
  };
}
