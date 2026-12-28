import { CONSTANTS } from '@constants';
import type { Moment, Sky, Spell, WindSpell } from '@models';
import { gustsBetween } from './wind.helper.ts';
import { atHour, dayAt, hourAt } from './zoned-time.helper.ts';

/**
 * @param at - a moment, in milliseconds since 1970.
 * @param sky - where it is.
 * @returns the hour the clock shows there.
 */
export function clockHour(at: number, { timeZone }: Pick<Sky, 'timeZone'>): number {
  return hourAt(new Date(at), timeZone);
}

/**
 * @param at - a moment of the small hours, or the midnight they begin at, in milliseconds since 1970.
 * @param sky - where it is.
 * @returns when people are up again: what comes after is not of that night.
 */
export function morningAfter(at: number, { timeZone }: Pick<Sky, 'timeZone'>): number {
  return atHour(dayAt(new Date(at), timeZone), CONSTANTS.HEADLINES.UP_HOUR, timeZone).getTime();
}

/**
 * Joins a preposition to an hour, as Italian does: `alle 17`, `dall’una`, `di mezzanotte`.
 *
 * @param preposition - the preposition alone.
 * @param hour - the hour, from 0 to 23.
 * @returns the two together.
 */
export function oclock(preposition: 'a' | 'da' | 'di', hour: number): string {
  if (hour === 0) return `${preposition} mezzanotte`;
  const joined = CONSTANTS.JOINED_PREPOSITIONS[preposition];
  return hour === 1 ? `${joined}’una` : `${joined}e ${hour}`;
}

/**
 * Says what falls or blows with its hours: until when, once it has begun, and from when before that. The sentence of the
 * day and the morning notice both take it from here, so each knows what the other has said already.
 *
 * @param spell - the spell, or the wind.
 * @param now - the moment it is said.
 * @param sky - where it is.
 * @returns the sentence: `Piove fino alle 18.`, `Vento forte dalle 14 alle 18.`
 */
export function spellWords(spell: Spell | WindSpell, now: Omit<Moment, 'day'>, sky: Pick<Sky, 'timeZone'>): string {
  const { kind, from, to } = spell;
  if (from <= now.at) {
    const comesAndGoes = spell.kind === 'rain' && spell.broken ? ' a tratti' : '';
    return `${CONSTANTS.HEADLINES.BEGUN[kind]}${comesAndGoes} ${untilHour(to, now, sky)}.`;
  }
  const hour = clockHour(from, sky);
  switch (kind) {
    case 'storm':
      return `Temporale ${oclock('a', hour)}.`;
    case 'snow':
      return `Neve ${oclock('da', hour)}.`;
    case 'fog':
      return `Nebbia ${oclock('da', hour)}.`;
    case 'light':
      return `Due gocce ${oclock('a', hour)}.`;
    default: {
      // Without its day, an hour of tomorrow would be taken for one of today.
      const end = to > now.midnight ? '' : ` ${oclock('a', clockHour(to, sky))}`;
      return `${CONSTANTS.HEADLINES.BEGUN[kind]} ${oclock('da', hour)}${end}.`;
    }
  }
}

/**
 * Says how strong the wind is in what falls or blows, for the time its words speak of. Once it has begun they say until
 * when, and it is all of it; before that they may not, and the gusts of the days after would be taken for the ones of
 * this day.
 *
 * @param spell - the spell, or the wind.
 * @param now - the moment it is said.
 * @param sky - its hours.
 * @returns the sentence: `Raffiche a 90 all’ora.`; empty when the wind is not a strong one.
 */
export function gustsIn(
  { from, to }: Spell | WindSpell,
  now: Omit<Moment, 'day'>,
  sky: Pick<Sky, 'hours' | 'timeZone'>,
): string {
  const end = from > now.at ? Math.min(to, morningAfter(now.midnight, sky)) : to;
  return gustsBetween(sky.hours, Math.max(from, now.at), end);
}

/**
 * Says until when something lasts, as a person would: the hour when it is close, the day when it is not.
 *
 * @param to - when it ends, in milliseconds since 1970.
 * @param now - the moment it is said.
 * @param sky - where it is.
 * @returns the words, from `fino` on.
 */
function untilHour(to: number, now: Omit<Moment, 'day'>, { timeZone }: Pick<Sky, 'timeZone'>): string {
  const { EARLY_HOUR, LATE_HOUR, UP_HOUR } = CONSTANTS.HEADLINES;
  const end = clockHour(to, { timeZone });
  if (to <= now.midnight) return `fino ${oclock('a', end)}`;
  // Midnight is where a day ends, and not a part of the next one.
  const day = dayAt(new Date(to - 1), timeZone);
  if (day !== dayAt(new Date(now.midnight), timeZone)) return `fino a ${weekdayOf(day)}`;
  if (end === 0 || end > UP_HOUR) return 'fino a domani';
  // In the small hours `stanotte` is the night there is, and not the one to come.
  if (now.hour < EARLY_HOUR) return 'fino alla prossima notte';
  return now.hour >= LATE_HOUR ? `fino ${oclock('a', end)}` : 'fino a stanotte';
}

/**
 * @param day - a day, as `YYYY-MM-DD`.
 * @returns its name in the week: `mercoledì`.
 */
function weekdayOf(day: string): string {
  return new Intl.DateTimeFormat(CONSTANTS.LOCALE, { weekday: 'long', timeZone: 'UTC' }).format(new Date(day));
}
