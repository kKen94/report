import { CONSTANTS } from '@constants';
import type { DayRow, Weather } from '@models';
import { addDays, weekdayOf } from './days.helper';
import { weatherDayAt } from './sky.helper';
import { factsOf } from './weather-facts.helper';
import { hourRowsOf, weatherHoursOn } from './weather-hours.helper';
import { capitalOf, degreesOf } from './words.helper';

/**
 * Lists the days of weather after today, each with its temperatures among those of all of them, its hours and what
 * there is to know of it.
 *
 * @param weather - the weather.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place.
 * @returns the days.
 */
export function dayRowsOf(weather: Weather, now: number, timeZone: string): DayRow[] {
  const days = weather.days.filter(({ from }) => from > now);
  const known = days.flatMap(({ low, high }) => (low === undefined || high === undefined ? [] : [low, high]));
  const coldest = Math.min(...known);
  // On days that are all alike the bars would have no length to be measured on.
  const span = Math.max(1, Math.max(...known) - coldest);
  return days.map((each, index) => {
    const { day, condition, low, high, sun } = each;
    const hours = weatherHoursOn(weather, each);
    return {
      day,
      name: index === 0 && isTomorrow(weather, day, now) ? 'Domani' : capitalOf(weekdayOf(day)),
      icon: CONSTANTS.CONDITIONS[condition].icon,
      word: CONSTANTS.CONDITIONS[condition].word,
      low: degreesOf(low),
      high: degreesOf(high),
      range:
        low === undefined || high === undefined
          ? undefined
          : { from: ((low - coldest) / span) * 100, size: ((high - low) / span) * 100 },
      hours: hourRowsOf(weather, hours, now, timeZone),
      morning: typeof sun === 'string' ? undefined : hours.findLast(({ from }) => from <= sun.rise)?.from,
      facts: factsOf(hours, sun, timeZone),
    };
  });
}

/**
 * @param weather - the weather.
 * @param day - the first day after the moment it is.
 * @param now - the moment it is.
 * @returns whether it is tomorrow: in a report read days later it may not be.
 */
function isTomorrow(weather: Weather, day: string, now: number): boolean {
  const today = weatherDayAt(weather, now);
  return today !== undefined && addDays(today.day, 1) === day;
}
