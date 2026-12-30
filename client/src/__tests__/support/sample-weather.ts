import type { Report, Weather, WeatherAnswer, WeatherHour } from '@models';
import { MEASURES } from '../mocks/measures.mock';
import { sampleReport, sampleWeather } from './sample-report';

/**
 * Reads the weather of a report, which has to be there.
 *
 * @param report - the report.
 * @returns its weather.
 * @throws Error when it has none.
 */
export function weatherOf({ weather }: Report): Weather {
  if (!weather) throw new Error('The sample has no weather.');
  return weather;
}

/**
 * Changes the hours of a weather: the ones of the samples have the measures of a report kept by an older release.
 *
 * @param weather - the weather.
 * @param change - what an hour has that is different, by its number from the first midnight.
 * @returns the weather with those hours.
 */
export function withHours(
  weather: WeatherAnswer,
  change: (hour: number) => Partial<WeatherAnswer['hours'][number]>,
): WeatherAnswer {
  return { ...weather, hours: weather.hours.map((hour, index) => ({ ...hour, ...change(index) })) };
}

/**
 * Makes the hours of the Monday of the samples, as the pages read them, with all the measures.
 *
 * @param change - what an hour has that is different, by its number.
 * @returns the hours.
 */
export function measuredDay(
  change: (hour: number) => Partial<WeatherAnswer['hours'][number]> = () => ({}),
): WeatherHour[] {
  const weather = withHours(sampleWeather(), hour => ({ ...MEASURES, ...change(hour) }));
  return weatherOf(sampleReport({ weather })).hours.slice(0, 24);
}
