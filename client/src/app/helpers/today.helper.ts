import { CONSTANTS } from '@constants';
import type { Moment, Report, Sentence, Today, Weather } from '@models';
import { agendaOf } from './agenda.helper';
import { dayLineOf } from './day-line.helper';
import { dayLabelOf } from './days.helper';
import { deadlineLineOf } from './deadlines.helper';
import { houseTileOf } from './house.helper';
import { kitchenTileOf } from './kitchen.helper';
import { newsTileOf } from './news.helper';
import { zoneOf } from './report.helper';
import { skyAt } from './sky.helper';
import { dayRowsOf, hourRowsOf, readingAt, soonRowsOf, tomorrowReading } from './today-rows.helper';
import { tripsTileOf } from './trips.helper';
import { atHour, sinceWhen, wallClockOf } from './wall-clock.helper';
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
  const { place, weather, deadlines } = report;
  const line = dayLineOf(report, now, timeZone);
  return {
    title: [capitalOf(dayLabelOf(day)), ...(place ? [place.name] : [])].join(', '),
    minutes,
    line,
    soon: soonRowsOf(report, now, timeZone, line?.isTomorrow ?? false),
    agenda: agendaOf(report, now, timeZone),
    deadlines: { line: deadlineLineOf(deadlines, day), done: deadlines.map(({ done }) => done) },
    news: newsTileOf(report, read),
    trips: tripsTileOf(report, now),
    house: houseTileOf(report, now),
    kitchen: kitchenTileOf(report, now),
    hours: weather ? hourRowsOf(weather, now, timeZone) : [],
    days: weather ? dayRowsOf(weather, now) : [],
    updated: weather && `Aggiornato ${sinceWhen(weather.readAt, now, timeZone)}`,
    stations: weather?.stations,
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
  const timeZone = zoneOf(report);
  const instant = peek ?? now;
  const isTomorrow = peek === undefined && dayLineOf(report, now, timeZone)?.isTomorrow === true;
  const reading = readingAt(weather, instant);
  return {
    sky: skyAt(weather, instant),
    words: headlineAt(weather, instant),
    reading: isTomorrow
      ? tomorrowReading(weather, now)
      : (peek === undefined ? `Adesso ${reading}` : `${reading} ${atHour(peek, timeZone)}`).trim(),
  };
}

/**
 * @param weather - the weather; nothing when it is not known.
 * @param instant - the moment.
 * @returns the sentence of that moment, or that nobody knows.
 */
function headlineAt(weather: Weather | undefined, instant: number): Sentence {
  const isKnown = weather?.hours.some(({ from }) => from <= instant && instant < from + CONSTANTS.HOUR_MS) ?? false;
  const headline = isKnown ? weather?.headlines.findLast(({ from }) => from <= instant) : undefined;
  return headline ?? CONSTANTS.NO_HEADLINE;
}
