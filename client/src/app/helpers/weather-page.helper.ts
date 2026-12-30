import { CONSTANTS } from '@constants';
import type { HourRow, Report, Sentence, WeatherHour, WeatherMoment, WeatherPage } from '@models';
import { dayLineOf } from './day-line.helper';
import { measuresOf } from './measures.helper';
import { zoneOf } from './report.helper';
import { skyAt, weatherDayAt } from './sky.helper';
import { sinceWhen } from './wall-clock.helper';
import { dayRowsOf } from './weather-days.helper';
import { nextHourRowsOf, weatherHourAt } from './weather-hours.helper';
import { highLowOf, readingAt, whenAt } from './weather-reading.helper';
import { capitalOf, degreesOf } from './words.helper';

/**
 * Makes the page of the weather.
 *
 * @param report - the report.
 * @param now - the moment it is.
 * @returns the page, with every hour as it is in the place of the report; an empty one when nobody knows the weather.
 */
export function weatherPageOf(report: Report, now: number): WeatherPage {
  const timeZone = zoneOf(report);
  const { place, weather } = report;
  const hours = weather ? nextHourRowsOf(weather, now, timeZone) : [];
  return {
    title: place ? [place.name] : [],
    line: dayLineOf(report, now, timeZone),
    hours,
    legend: legendOf(hours),
    days: weather ? dayRowsOf(weather, now, timeZone) : [],
    updated: weather && `Aggiornato ${sinceWhen(weather.readAt, now, timeZone)}`,
    stations: weather?.stations,
  };
}

/**
 * Says how the weather is at a moment.
 *
 * @param report - the report.
 * @param now - the moment it is.
 * @param peek - the moment to look at; nothing for now.
 * @returns the sky, its temperature and the ones of its day, its words and what it measures.
 */
export function weatherMomentOf(report: Report, now: number, peek: number | undefined): WeatherMoment {
  const { weather } = report;
  const instant = peek ?? now;
  const hour = weatherHourAt(weather, instant);
  return {
    sky: skyAt(weather, instant),
    degrees: hour?.temperature === undefined ? undefined : degreesOf(hour.temperature),
    highLow: highLowOf(weatherDayAt(weather, instant)),
    words: hour ? wordsOf(hour) : CONSTANTS.NO_HEADLINE,
    reading: whenAt(report, now, peek),
    spoken: readingAt(report, now, peek),
    measures: weather ? measuresOf(weather, instant, zoneOf(report)) : [],
  };
}

/**
 * @param hours - the hours listed.
 * @returns what their numbers of the wind are; nothing when none has any.
 */
function legendOf(hours: readonly HourRow[]): string | undefined {
  if (hours.every(({ wind }) => wind === undefined)) return undefined;
  return hours.some(({ gusts }) => gusts !== undefined)
    ? 'Vento in km/h, in grassetto le raffiche più forti'
    : 'Vento in km/h';
}

/**
 * @param hour - an hour of weather.
 * @returns what the sky does, and how it feels: `Nuvole,` and `percepiti 3°.`
 */
function wordsOf({ condition, feels }: WeatherHour): Sentence {
  const word = capitalOf(CONSTANTS.CONDITIONS[condition].word);
  return feels === undefined
    ? { lead: `${word}.`, rest: '' }
    : { lead: `${word},`, rest: `percepiti ${degreesOf(feels)}.` };
}
