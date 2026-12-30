import { CONSTANTS } from '@constants';
import type { Moment, Report, Sentence, Today, Weather } from '@models';
import { agendaOf } from './agenda.helper';
import { dayLineOf } from './day-line.helper';
import { dayLabelOf } from './days.helper';
import { deadlineWordsOf } from './deadlines.helper';
import { houseTileOf, isHousePaused } from './house.helper';
import { newsTileOf } from './news.helper';
import { zoneOf } from './report.helper';
import { skyAt, weatherDayAt } from './sky.helper';
import { soonRowsOf } from './today-rows.helper';
import { tripsTileOf } from './trips.helper';
import { wallClockOf } from './wall-clock.helper';
import { weatherHourAt } from './weather-hours.helper';
import { highLowOf, readingAt } from './weather-reading.helper';
import { capitalOf } from './words.helper';

/**
 * Makes the page of the day.
 *
 * @param report - the report.
 * @param read - the stories of the news the person has read, by their ids.
 * @param now - the moment it is.
 * @returns the page, with every hour as it is in the place of the report.
 */
export function todayOf(report: Report, read: readonly string[], now: number): Today {
  const timeZone = zoneOf(report);
  const { day, minutes } = wallClockOf(now, timeZone);
  const { place, weather, deadlines, hasAssistant } = report;
  const line = dayLineOf(report, now, timeZone);
  return {
    title: [capitalOf(dayLabelOf(day)), ...(place ? [place.name] : [])],
    highLow: highLowOf(weatherDayAt(weather, now)),
    minutes,
    line,
    soon: soonRowsOf(report, now, timeZone, line?.isTomorrow ?? false),
    ...partsOf(report),
    agenda: agendaOf(report, now, timeZone),
    deadlines: {
      words: hasAssistant || deadlines.length > 0 ? deadlineWordsOf(deadlines, day) : CONSTANTS.PAUSED_WORDS,
      details: [],
      done: deadlines.map(({ done }) => done),
    },
    news: newsTileOf(report, read),
    trips: tripsTileOf(report, now),
    house: houseTileOf(report, now),
  };
}

/**
 * Says how things are at a moment of the day.
 *
 * @param report - the report.
 * @param now - the moment it is.
 * @param peek - the moment to look at; nothing for now.
 * @returns the sky, its words and its weather.
 */
export function momentOf(report: Report, now: number, peek: number | undefined): Moment {
  const { weather } = report;
  const instant = peek ?? now;
  return {
    sky: skyAt(weather, instant),
    words: headlineAt(weather, instant),
    reading: readingAt(report, now, peek),
  };
}

/**
 * @param report - the report.
 * @returns the tiles of the day, and the links to what has none because it waits for an assistant at home.
 */
function partsOf(report: Report): Pick<Today, 'tiles' | 'paused'> {
  const { TILES, PAUSED_LINKS, DEADLINES_LINK, PARCELS_LINK, PAGES } = CONSTANTS;
  const { deadlines, trips, hasAssistant } = report;
  // What was written before is there in any case.
  if (hasAssistant || deadlines.length > 0 || trips.length > 0) return { tiles: TILES.ALL, paused: PAUSED_LINKS };
  return isHousePaused(report)
    ? { tiles: TILES.FEW, paused: [DEADLINES_LINK, PARCELS_LINK, PAGES.TRIPS, ...PAUSED_LINKS] }
    : { tiles: TILES.FIRST, paused: [DEADLINES_LINK, PAGES.TRIPS, ...PAUSED_LINKS] };
}

/**
 * @param weather - the weather; nothing when it is not known.
 * @param instant - the moment.
 * @returns the sentence of that moment, or that nobody knows.
 */
function headlineAt(weather: Weather | undefined, instant: number): Sentence {
  const headline = weatherHourAt(weather, instant) && weather?.headlines.findLast(({ from }) => from <= instant);
  return headline ?? CONSTANTS.NO_HEADLINE;
}
