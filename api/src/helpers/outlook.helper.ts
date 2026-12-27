import { CONSTANTS } from '@constants';
import type { Moment, Sky, Spell, WeatherDay } from '@models';
import { addDays, dayAt, hourAt } from './zoned-time.helper.ts';

/**
 * Says in a few words how the next day is: tomorrow or, after midnight, the day about to begin.
 *
 * @param now - the moment it is said.
 * @param sky - the days, and what falls in them.
 * @param falling - what the first half of the sentence is about, when it is a spell: the same again is `ancora`.
 * @returns the sentence.
 */
export function outlook(now: Moment, sky: Sky, falling?: Spell['kind']): string {
  const conditionOf = (name: string): WeatherDay['condition'] | undefined =>
    sky.days.find(({ day }) => day === name)?.condition;
  const { day: today, condition } = now.day;
  if (now.hour < CONSTANTS.HEADLINES.EARLY_HOUR) {
    return `Oggi ${wordsFor(condition, conditionOf(addDays(today, -1)), falling, isDry(today, sky))}.`;
  }
  const tomorrow = addDays(today, 1);
  const next = conditionOf(tomorrow);
  return next === undefined
    ? 'Domani si vedrà.'
    : `Domani ${wordsFor(next, condition, falling, isDry(tomorrow, sky))}.`;
}

/**
 * @param day - a day.
 * @param sky - its hours, and what falls in them.
 * @returns whether nothing falls in it from when people are up: the word for a day forgives an hour of rain, a promise
 * does not.
 */
function isDry(day: string, { hours, spells, timeZone }: Sky): boolean {
  const falls = (at: number): boolean => spells.some(({ kind, from, to }) => kind !== 'fog' && from <= at && at < to);
  return !hours.some(
    ({ from }) =>
      falls(from.getTime()) && hourAt(from, timeZone) >= CONSTANTS.HEADLINES.UP_HOUR && dayAt(from, timeZone) === day,
  );
}

/**
 * @param condition - how the day is.
 * @param before - how the one before it is, if it is known: the news is what changes.
 * @param falling - what falls in the meantime, if anything.
 * @param isDryDay - whether nothing falls in the day.
 * @returns the words, after `Domani`.
 */
function wordsFor(
  condition: WeatherDay['condition'],
  before: WeatherDay['condition'] | undefined,
  falling: Spell['kind'] | undefined,
  isDryDay: boolean,
): string {
  const isAgain = condition === before || condition === falling;
  const wasLight = before === 'drizzle' || before === 'shower' || falling === 'light';
  const wasWet = wasLight || before === 'rain' || before === 'storm' || falling === 'rain' || falling === 'storm';
  switch (condition) {
    case 'clear':
      if (before === undefined) return 'c’è il sole';
      return before === 'clear' || before === 'partly' ? 'ancora sole' : 'torna il sole';
    case 'partly':
      return 'sole e nuvole';
    case 'cloud':
      return wasWet && isDryDay ? 'grigio, ma non piove' : 'è grigio';
    case 'drizzle':
    case 'shower':
      return wasLight ? 'ancora due gocce' : 'due gocce';
    case 'rain':
      return wasWet ? 'piove ancora' : 'piove';
    case 'storm':
      return isAgain ? 'ancora temporali' : 'temporali';
    case 'snow':
      return isAgain ? 'nevica ancora' : 'nevica';
    case 'fog':
      return isAgain ? 'c’è ancora nebbia' : 'c’è nebbia';
  }
}
