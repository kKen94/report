import { CONSTANTS } from '@constants';
import type { Headline, Moment, Sky, Spell, WeatherDay, WeatherHour, Wind, WindSpell } from '@models';
import { clockHour, gustsIn, morningAfter, oclock, spellWords } from './hour-words.helper.ts';
import { outlook } from './outlook.helper.ts';
import { isDark, isLate, isSunny, quietSky } from './quiet-sky.helper.ts';
import { spellsOf, worstSpell } from './spells.helper.ts';
import { gustsBetween, strongestGust, windsOf } from './wind.helper.ts';
import { addDays, startOfDay } from './zoned-time.helper.ts';

/**
 * Writes the sentences of today and of the two days after: one for each moment, put together while it stays the same.
 * Every page, the morning notice and any screen to come say the same one.
 *
 * @param hours - the hours, from the midnight today began at.
 * @param days - the days, from today.
 * @param timeZone - the zone of the place.
 * @returns the sentences, each from when it is true.
 */
export function headlinesOf(hours: readonly WeatherHour[], days: readonly WeatherDay[], timeZone: string): Headline[] {
  const winds = windsOf(hours);
  const sky = { hours, days, spells: spellsOf(hours), timeZone };
  const headlines: Headline[] = [];
  for (const moment of days.slice(0, CONSTANTS.HEADLINES.DAYS).flatMap(day => momentsOf(day, sky))) {
    const [lead, rest] = sentenceAt(moment, { ...sky, winds: winds.map(wind => windFrom(moment, wind, sky)) });
    const before = headlines.at(-1);
    if (before?.lead !== lead || before.rest !== rest) headlines.push({ from: new Date(moment.at), lead, rest });
  }
  return headlines;
}

/**
 * @param day - a day.
 * @param sky - its hours.
 * @returns the moments of the day a sentence can change at: each hour, the last light and the sunset.
 */
function momentsOf(day: WeatherDay, sky: Pick<Sky, 'hours' | 'timeZone'>): Moment[] {
  const midnight = startOfDay(addDays(day.day, 1), sky.timeZone).getTime();
  const starts = sky.hours.map(({ from }) => from.getTime()).filter(at => at >= day.from.getTime() && at < midnight);
  const sunset = day.daylight === 'sun' ? day.sunset.getTime() : null;
  const lights = sunset === null ? [] : [sunset - CONSTANTS.HEADLINES.LAST_LIGHT_MS, sunset];
  return [...starts, ...lights]
    .sort((one, two) => one - two)
    .map(at => ({ at, hour: clockHour(at, sky), day, midnight }));
}

/**
 * Judges a wind by its gusts still to come before midnight, or before the morning once it is dark: the ones of the night
 * before, and of the day after, do not make this day a grave one.
 *
 * @param now - the moment.
 * @param wind - the wind.
 * @param sky - the hours.
 * @returns the wind, with how grave it is.
 */
function windFrom(now: Moment, wind: Wind, sky: Pick<Sky, 'hours' | 'timeZone'>): WindSpell {
  const horizon = isDark(now) ? morningAfter(now.midnight, sky) : now.midnight;
  const end = wind.from < horizon ? Math.min(wind.to, horizon) : wind.to;
  const strongest = strongestGust(sky.hours, Math.max(wind.from, now.at), end);
  return { ...wind, kind: strongest >= CONSTANTS.WIND.SEVERE ? 'gale' : 'wind' };
}

/**
 * Chooses what a moment is about: what is about to fall or blow, if it is worse than what already does, which then goes
 * beside it; what there is, what has just stopped, or the sky.
 *
 * @param now - the moment.
 * @param sky - the hours, the days, the spells and the winds.
 * @returns the two halves of the sentence.
 */
function sentenceAt(now: Moment, sky: Sky): [string, string] {
  const { at, midnight } = now;
  const inside = worstSpell(goingOn(now, sky));
  const next = togetherIn(sky).filter(spell => spell.from > at && (!inside || isWorse(spell, inside)));
  const beforeMidnight = next.filter(({ from }) => from < midnight);
  const ofNight = next.filter(spell => isOfNight(spell, now, sky));
  const tonight = worstSpell(ofNight);
  // What comes before midnight is said first, unless it is the night that brings the worst.
  const isNightWorse = tonight !== undefined && isSevere(tonight) && !beforeMidnight.some(isSevere);
  if (tonight && (ofNight[0] === next[0] || isNightWorse)) {
    const until = Math.min(tonight.to, morningAfter(tonight.from, sky));
    return [
      CONSTANTS.HEADLINES.TONIGHT[tonight.kind],
      besideIt(gustsBetween(sky.hours, tonight.from, until), now, sky) || outlook(now, sky, tonight.kind),
    ];
  }

  const later = worstSpell(beforeMidnight.filter(spell => isWorthSaying(spell, now, sky)));
  if (later) return beforeSpell(later, now, sky);
  if (inside) return duringSpell(inside, now, sky);

  const over = sky.spells.findLast(({ to }) => to <= at && at - to < CONSTANTS.HEADLINES.OVER_MS);
  return over ? afterSpell(over, now, sky) : quietSky(now, sky);
}

/**
 * @param now - a moment.
 * @param sky - the spells and the winds.
 * @returns the ones the moment is in.
 */
function goingOn({ at }: Moment, sky: Sky): (Spell | WindSpell)[] {
  return togetherIn(sky).filter(({ from, to }) => from <= at && at < to);
}

/**
 * @param sky - the spells and the winds.
 * @returns all of them, as they begin.
 */
function togetherIn({ spells, winds }: Sky): (Spell | WindSpell)[] {
  return [...spells, ...winds].sort((one, two) => one.from - two.from);
}

/**
 * @param spell - a spell still to come.
 * @param now - the moment.
 * @param sky - where it is.
 * @returns whether it begins this night, while people sleep, and the evening has come already.
 */
function isOfNight({ from }: Spell | WindSpell, now: Moment, sky: Sky): boolean {
  const { EARLY_HOUR, UP_HOUR, THIS_NIGHT_MS } = CONSTANTS.HEADLINES;
  if (now.hour >= EARLY_HOUR && !isDark(now)) return false;
  return from - now.at < THIS_NIGHT_MS && clockHour(from, sky) < UP_HOUR;
}

/**
 * @param spell - a spell.
 * @returns whether it is a wind.
 */
function isWind(spell: Spell | WindSpell): spell is WindSpell {
  return spell.kind === 'gale' || spell.kind === 'wind';
}

/**
 * @param spell - a spell.
 * @returns whether it changes the plans of a whole day, wherever it is in it.
 */
function isSevere({ kind }: Spell | WindSpell): boolean {
  return kind === 'storm' || kind === 'snow' || kind === 'gale';
}

/**
 * @param one - a spell.
 * @param other - another one.
 * @returns whether the first is worse than the other for who is outside.
 */
function isWorse(one: Spell | WindSpell, other: Spell | WindSpell): boolean {
  const { WORST_FIRST } = CONSTANTS.HEADLINES;
  return WORST_FIRST.indexOf(one.kind) < WORST_FIRST.indexOf(other.kind);
}

/**
 * @param spell - a spell of the rest of the day.
 * @param now - the moment.
 * @param sky - where it is.
 * @returns whether to speak of it already: what comes in the evening waits for the afternoon, unless it changes the plans
 * of the whole day.
 */
function isWorthSaying(spell: Spell | WindSpell, now: Moment, sky: Sky): boolean {
  if (isSevere(spell) || !isLate(clockHour(spell.from, sky))) return true;
  return spell.from - now.at <= CONSTANTS.HEADLINES.EVENING_NOTICE_MS || isDark(now);
}

/**
 * Says until when it lasts, and how strong the wind is if it blows. What is left of a storm is good news, unless something
 * as grave is on its way.
 *
 * @param spell - the worst of what falls or blows at that moment.
 * @param now - the moment.
 * @param sky - the rest of the sky.
 * @returns the two halves of the sentence.
 */
function duringSpell(spell: Spell | WindSpell, now: Moment, sky: Sky): [string, string] {
  const lead = spellWords(spell, now, sky);
  // A wind that is still to come waits: it has a sentence of its own when its time comes.
  const gusts = goingOn(now, sky).some(isWind) ? gustsIn(spell, now, sky) : '';
  if (gusts || isWind(spell)) return [lead, gusts];
  const followsStorm = sky.spells.some(({ kind, to }) => kind === 'storm' && to === spell.from);
  const isOver = !togetherIn(sky).some(
    other => isSevere(other) && other.from > now.at && other.from - now.at < CONSTANTS.HEADLINES.THIS_NIGHT_MS,
  );
  if (followsStorm && isOver && !isSevere(spell)) return ['Il peggio è passato.', lead];
  return [lead, isLate(now.hour) ? outlook(now, sky, spell.kind) : CONSTANTS.HEADLINES.ADVICE[spell.kind]];
}

/**
 * Says when it begins, then what goes on until then, how strong the wind is in it, or what to do before.
 *
 * @param spell - the worst of the spells of the rest of the day.
 * @param now - the moment.
 * @param sky - where it is.
 * @returns the two halves of the sentence.
 */
function beforeSpell(spell: Spell | WindSpell, now: Moment, sky: Sky): [string, string] {
  const { kind, from, to } = spell;
  const hour = clockHour(from, sky);
  const beside = besideIt(gustsIn(spell, now, sky), now, sky);
  if (kind === 'rain' && isLate(hour)) return ['Stasera piove.', beside || `Comincia ${oclock('a', hour)}.`];
  if (beside || isWind(spell)) return [spellWords(spell, now, sky), beside];
  if (kind === 'rain' && to - from > 3 * CONSTANTS.HOUR_MS) return [`Esci prima ${oclock('di', hour)},`, 'poi piove.'];
  return [spellWords(spell, now, sky), adviceBefore(spell, hour)];
}

/**
 * Chooses what goes beside something still to come: what falls already, how strong the wind is in it, or the wind that
 * blows already and drops before.
 *
 * @param gusts - how strong the wind is in it; empty when it is not.
 * @param now - the moment.
 * @param sky - the spells and the winds.
 * @returns the second half of the sentence; empty when none of them is there.
 */
function besideIt(gusts: string, now: Moment, sky: Sky): string {
  const here = goingOn(now, sky);
  const isWindy = here.some(isWind);
  switch (worstSpell(here.filter(spell => !isWind(spell)))?.kind) {
    case undefined:
      return gusts || (isWindy ? 'Intanto c’è vento forte.' : '');
    case 'fog':
      return 'Intanto c’è nebbia.';
    case 'snow':
      return 'Intanto nevica.';
    case 'light':
      return isWindy ? 'Intanto due gocce e vento forte.' : 'Intanto due gocce.';
    default:
      return isWindy ? 'Intanto piove e c’è vento.' : 'Intanto piove.';
  }
}

/**
 * @param spell - a spell still to come.
 * @param hour - the hour it begins at.
 * @returns what to do before it.
 */
function adviceBefore({ kind, from, to }: Spell, hour: number): string {
  switch (kind) {
    case 'storm':
      return hour < 12 ? 'Aspetta a uscire.' : 'Rientra prima.';
    case 'snow':
      return isLate(hour) ? 'Rientra prima.' : 'Parti mezz’ora prima.';
    case 'rain':
      return 'Esci prima o aspetta.';
    case 'fog':
      return hour < 12 ? 'Se guidi, vai piano.' : 'Meglio rientrare prima.';
    case 'light':
      return to - from <= 2 * CONSTANTS.HOUR_MS ? 'Durano poco.' : 'Basta il cappuccio.';
  }
}

/**
 * Says that it is over, for the first hours after it.
 *
 * @param spell - the spell that has just ended, with nothing else before midnight.
 * @param now - the moment.
 * @param sky - the rest of the sky.
 * @returns the two halves of the sentence.
 */
function afterSpell({ kind }: Spell, now: Moment, sky: Sky): [string, string] {
  const lead = CONSTANTS.HEADLINES.OVER[kind];
  const { day, at } = now;
  if (day.daylight !== 'sun' || isLate(now.hour) || isDark(now)) return [lead, outlook(now, sky)];
  if (kind === 'snow') return [lead, 'Attenzione a dove cammini.'];
  const until = Math.min(at + CONSTANTS.HEADLINES.OVER_MS, day.sunset.getTime());
  const sunComes = sky.hours.some(({ from, condition }) => {
    const start = from.getTime();
    return start + CONSTANTS.HOUR_MS > at && start < until && isSunny(condition);
  });
  return [lead, sunComes ? 'Torna il sole.' : 'Ma resta grigio.'];
}
