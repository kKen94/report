import { CONSTANTS } from '@constants';
import type { HighLow, Report, Weather, WeatherDay } from '@models';
import { dayLineOf } from './day-line.helper';
import { zoneOf } from './report.helper';
import { atHour } from './wall-clock.helper';
import { weatherHourAt } from './weather-hours.helper';
import { capitalOf, degreesOf } from './words.helper';

/**
 * Writes the weather of a moment, under the line of the day.
 *
 * @param report - the report.
 * @param now - the moment it is.
 * @param peek - the moment to look at; nothing for now.
 * @returns the weather: `Adesso 6°, nuvole`, `8°, pioggia alle 14`, or what tomorrow brings once the line is of it.
 */
export function readingAt(report: Report, now: number, peek: number | undefined): string {
  const { weather } = report;
  if (peek === undefined) {
    return isLineOfTomorrow(report, now) ? tomorrowReading(weather, now) : `Adesso ${weatherAt(weather, now)}`.trim();
  }
  return `${weatherAt(weather, peek)} ${hourAt(report, now, peek)}`.trim();
}

/**
 * Writes the moment the line of the day shows, where its weather is written already.
 *
 * @param report - the report.
 * @param now - the moment it is.
 * @param peek - the moment to look at; nothing for now.
 * @returns the moment: `Adesso`, `Alle 14`, `Domani alle 9`.
 */
export function whenAt(report: Report, now: number, peek: number | undefined): string {
  if (peek !== undefined) return capitalOf(hourAt(report, now, peek));
  return isLineOfTomorrow(report, now) ? tomorrowReading(report.weather, now) : 'Adesso';
}

/**
 * @param report - the report.
 * @param now - the moment it is.
 * @returns whether the line of the day is tomorrow's: today has no light left.
 */
function isLineOfTomorrow(report: Report, now: number): boolean {
  return dayLineOf(report, now, zoneOf(report))?.isTomorrow === true;
}

/**
 * @param report - the report.
 * @param now - the moment it is.
 * @param peek - a moment of the line.
 * @returns its hour, with its day when it is tomorrow: `alle 14`, `domani alle 9`.
 */
function hourAt(report: Report, now: number, peek: number): string {
  return `${isLineOfTomorrow(report, now) ? 'domani ' : ''}${atHour(peek, zoneOf(report))}`;
}

/**
 * @param weather - the weather; nothing when it is not known.
 * @param instant - a moment.
 * @returns the temperature and the weather: `11°, pioggia`; nothing when the forecast does not reach the moment.
 */
export function weatherAt(weather: Weather | undefined, instant: number): string {
  const hour = weatherHourAt(weather, instant);
  if (!hour) return '';
  const { word } = CONSTANTS.CONDITIONS[hour.condition];
  return hour.temperature === undefined ? word : `${degreesOf(hour.temperature)}, ${word}`;
}

/**
 * @param day - a day of weather; nothing when the forecast does not reach it.
 * @returns its highest and its lowest temperature; nothing when nobody knows both.
 */
export function highLowOf(day: WeatherDay | undefined): HighLow | undefined {
  if (day?.low === undefined || day.high === undefined) return undefined;
  return { high: degreesOf(day.high), low: degreesOf(day.low) };
}

/**
 * @param weather - the weather.
 * @param now - the moment it is.
 * @returns the lowest and the highest temperature of tomorrow: `Domani, da −1° a 7°`.
 */
function tomorrowReading(weather: Weather | undefined, now: number): string {
  const tomorrow = highLowOf(weather?.days.find(({ from }) => from > now));
  return tomorrow ? `Domani, da ${tomorrow.low} a ${tomorrow.high}` : 'Domani';
}
