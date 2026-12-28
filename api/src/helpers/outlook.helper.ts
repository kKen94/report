import { CONSTANTS } from '@constants';
import type { Moment, Sky, Spell, WeatherDay, WindSpell } from '@models';
import { addDays, dayAt, hourAt, isByDay } from './zoned-time.helper.ts';

/**
 * Says in a few words how the next day is: tomorrow or, after midnight, the day about to begin.
 *
 * @param now - the moment it is said.
 * @param sky - the days, and what falls and blows in them.
 * @param falling - what the first half of the sentence is about, when it is a spell: the same again is `ancora`.
 * @returns the sentence.
 */
export function outlook(now: Moment, sky: Sky, falling?: (Spell | WindSpell)['kind']): string {
  const conditionOf = (name: string): WeatherDay['condition'] | undefined =>
    sky.days.find(({ day }) => day === name)?.condition;
  const [when, day] =
    now.hour < CONSTANTS.HEADLINES.EARLY_HOUR ? ['Oggi', now.day.day] : ['Domani', addDays(now.day.day, 1)];
  const condition = conditionOf(day);
  if (condition === undefined) return `${when} si vedrà.`;
  if (isWindy(day, condition, sky)) return `${when} vento forte.`;
  return `${when} ${wordsFor(condition, conditionOf(addDays(day, -1)), falling, isDry(day, sky))}.`;
}

/**
 * @param day - a day.
 * @param condition - the word for its sky.
 * @param sky - its hours, and the winds.
 * @returns whether the wind is what to say of it: a severe one at any hour people are outside in, a strong one when it
 * lasts and it does not rain; a storm and the snow are worse.
 */
function isWindy(day: string, condition: WeatherDay['condition'], { hours, winds, timeZone }: Sky): boolean {
  if (condition === 'storm' || condition === 'snow') return false;
  const blowing = hours.filter(
    ({ from }) =>
      isByDay(from, day, timeZone) && winds.some(wind => wind.from <= from.getTime() && from.getTime() < wind.to),
  );
  const isSevere = blowing.some(({ gusts }) => (gusts ?? 0) >= CONSTANTS.WIND.SEVERE);
  return isSevere || (condition !== 'rain' && blowing.length >= CONSTANTS.WEATHER.DAY_WORD.WIND);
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
  falling: (Spell | WindSpell)['kind'] | undefined,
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
