import { CONSTANTS } from '@constants';
import type { Spell, WeatherHour, WindSpell } from '@models';

/**
 * Puts together the hours in which something falls, or the fog stays. A dry hour between two wet ones does not end a
 * rain: it is a rain that comes and goes. A storm and a snowfall are spells of their own, even in the middle of a rain.
 *
 * @param hours - the hours, in order.
 * @returns the spells, in order.
 */
export function spellsOf(hours: readonly WeatherHour[]): Spell[] {
  const spells: Spell[] = [];
  for (const { from, condition } of hours) {
    const kind = kindOf(condition);
    if (kind === undefined) continue;
    const start = from.getTime();
    const last = spells.at(-1);
    const gap = last === undefined ? Infinity : start - last.to;
    if (last !== undefined && gap <= CONSTANTS.HOUR_MS && belongTogether(last.kind, kind)) {
      if (kind === 'rain') last.kind = 'rain';
      last.to = start + CONSTANTS.HOUR_MS;
      last.broken ||= gap > 0;
    } else {
      spells.push({ kind, from: start, to: start + CONSTANTS.HOUR_MS, broken: false });
    }
  }
  return spells;
}

/**
 * @param spells - some spells, and some winds.
 * @returns the worst for who is outside, the first of them when two are alike; none when there is none.
 */
export function worstSpell(spells: readonly (Spell | WindSpell)[]): Spell | WindSpell | undefined {
  return CONSTANTS.HEADLINES.WORST_FIRST.map(kind => spells.find(spell => spell.kind === kind)).find(
    spell => spell !== undefined,
  );
}

/**
 * @param condition - the condition of an hour.
 * @returns the kind of spell it is a part of; none for a dry sky.
 */
function kindOf(condition: WeatherHour['condition']): Spell['kind'] | undefined {
  if (condition === 'drizzle' || condition === 'shower') return 'light';
  return condition === 'clear' || condition === 'partly' || condition === 'cloud' ? undefined : condition;
}

/**
 * @param one - the kind of a spell.
 * @param other - the kind of the next hour.
 * @returns whether the hour goes on with the spell: a light rain and a real one are the same rain.
 */
function belongTogether(one: Spell['kind'], other: Spell['kind']): boolean {
  const isRain = (kind: Spell['kind']): boolean => kind === 'rain' || kind === 'light';
  return one === other || (isRain(one) && isRain(other));
}
