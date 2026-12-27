import { CONSTANTS } from '@constants';
import type { Headline, Moment, Sky, Spell, WeatherDay, WeatherHour } from '@models';
import { clockHour, oclock, untilHour } from './hour-words.helper.ts';
import { outlook } from './outlook.helper.ts';
import { isDark, isLate, isSunny, quietSky } from './quiet-sky.helper.ts';
import { spellsOf, worstSpell } from './spells.helper.ts';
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
  const sky: Sky = { hours, days, spells: spellsOf(hours), timeZone };
  const headlines: Headline[] = [];
  for (const moment of days.slice(0, CONSTANTS.HEADLINES.DAYS).flatMap(day => momentsOf(day, sky))) {
    const [lead, rest] = sentenceAt(moment, sky);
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
function momentsOf(day: WeatherDay, sky: Sky): Moment[] {
  const midnight = startOfDay(addDays(day.day, 1), sky.timeZone).getTime();
  const starts = sky.hours.map(({ from }) => from.getTime()).filter(at => at >= day.from.getTime() && at < midnight);
  const sunset = day.daylight === 'sun' ? day.sunset.getTime() : null;
  const lights = sunset === null ? [] : [sunset - CONSTANTS.HEADLINES.LAST_LIGHT_MS, sunset];
  return [...starts, ...lights]
    .sort((one, two) => one - two)
    .map(at => ({ at, hour: clockHour(at, sky), day, midnight }));
}

/**
 * Chooses what a moment is about: what is falling, what is about to, what has just stopped, or the sky.
 *
 * @param now - the moment.
 * @param sky - the hours, the days and the spells.
 * @returns the two halves of the sentence.
 */
function sentenceAt(now: Moment, sky: Sky): [string, string] {
  const { at, midnight } = now;
  const inside = sky.spells.find(({ from, to }) => from <= at && at < to);
  if (inside) return duringSpell(inside, now, sky);

  const next = sky.spells.filter(({ from }) => from > at);
  const beforeMidnight = next.filter(({ from }) => from < midnight);
  const ofNight = next.filter(spell => isOfNight(spell, now, sky));
  const tonight = worstSpell(ofNight);
  // What comes before midnight is said first, unless it is the night that brings the storm, or the snow.
  const isNightWorse = tonight !== undefined && isSevere(tonight) && !beforeMidnight.some(isSevere);
  if (tonight && (ofNight[0] === next[0] || isNightWorse)) {
    return [CONSTANTS.HEADLINES.TONIGHT[tonight.kind], outlook(now, sky, tonight.kind)];
  }

  const later = worstSpell(beforeMidnight.filter(spell => isWorthSaying(spell, now, sky)));
  if (later) return beforeSpell(later, sky);

  const over = sky.spells.findLast(({ to }) => to <= at && at - to < CONSTANTS.HEADLINES.OVER_MS);
  return over ? afterSpell(over, now, sky) : quietSky(now, sky);
}

/**
 * @param spell - a spell still to come.
 * @param now - the moment.
 * @param sky - where it is.
 * @returns whether it begins this night, while people sleep, and the evening has come already.
 */
function isOfNight({ from }: Spell, now: Moment, sky: Sky): boolean {
  const { EARLY_HOUR, UP_HOUR, THIS_NIGHT_MS } = CONSTANTS.HEADLINES;
  if (now.hour >= EARLY_HOUR && !isDark(now)) return false;
  return from - now.at < THIS_NIGHT_MS && clockHour(from, sky) < UP_HOUR;
}

/**
 * @param spell - a spell.
 * @returns whether it changes the plans of a whole day, wherever it is in it.
 */
function isSevere({ kind }: Spell): boolean {
  return kind === 'storm' || kind === 'snow';
}

/**
 * @param spell - a spell of the rest of the day.
 * @param now - the moment.
 * @param sky - where it is.
 * @returns whether to speak of it already: what comes in the evening waits for the afternoon, unless it is a storm or a
 * snowfall, which change the plans of the whole day.
 */
function isWorthSaying(spell: Spell, now: Moment, sky: Sky): boolean {
  if (isSevere(spell) || !isLate(clockHour(spell.from, sky))) return true;
  return spell.from - now.at <= CONSTANTS.HEADLINES.EVENING_NOTICE_MS || isDark(now);
}

/**
 * Says until when it lasts. Something worse that comes later today, or this night, is said first; what is left of a
 * storm is good news, unless another one is on its way.
 *
 * @param spell - the spell the moment is in.
 * @param now - the moment.
 * @param sky - the rest of the sky.
 * @returns the two halves of the sentence.
 */
function duringSpell(spell: Spell, now: Moment, sky: Sky): [string, string] {
  const until = untilHour(spell.to, now, sky);
  const [lead, advice] = {
    storm: [`Temporale ${until}.`, 'Aspetta a uscire.'],
    snow: [`Nevica ${until}.`, 'Parti mezz’ora prima.'],
    rain: [`Piove${spell.broken ? ' a tratti' : ''} ${until}.`, 'Prendi l’ombrello.'],
    light: [`Due gocce ${until}.`, 'Basta il cappuccio.'],
    fog: [`Nebbia ${until}.`, 'Se guidi, vai piano.'],
  }[spell.kind] as [string, string];
  if (!isSevere(spell)) {
    const worse = sky.spells.find(other => isSevere(other) && other.from >= spell.to);
    if (worse && (worse.from < now.midnight || isOfNight(worse, now, sky))) {
      return [beforeSpell(worse, sky)[0], spell.kind === 'fog' ? 'Intanto c’è nebbia.' : 'Intanto piove.'];
    }
    const isOver = worse === undefined || worse.from - now.at >= CONSTANTS.HEADLINES.THIS_NIGHT_MS;
    const followsStorm = sky.spells.some(({ kind, to }) => kind === 'storm' && to === spell.from);
    if (isOver && followsStorm) return ['Il peggio è passato.', lead];
  }
  return [lead, isLate(now.hour) ? outlook(now, sky, spell.kind) : advice];
}

/**
 * Says when it begins, and what to do before.
 *
 * @param spell - the worst of the spells of the rest of the day.
 * @param sky - where it is.
 * @returns the two halves of the sentence.
 */
function beforeSpell({ kind, from, to }: Spell, sky: Sky): [string, string] {
  const hour = clockHour(from, sky);
  const isMorning = hour < 12;
  switch (kind) {
    case 'storm':
      return [`Temporale ${oclock('a', hour)}.`, isMorning ? 'Aspetta a uscire.' : 'Rientra prima.'];
    case 'snow':
      return [`Neve ${oclock('da', hour)}.`, isLate(hour) ? 'Rientra prima.' : 'Parti mezz’ora prima.'];
    case 'rain':
      if (isLate(hour)) return ['Stasera piove.', `Comincia ${oclock('a', hour)}.`];
      if (to - from > 3 * CONSTANTS.HOUR_MS) return [`Esci prima ${oclock('di', hour)},`, 'poi piove.'];
      return [`Piove ${oclock('da', hour)} ${oclock('a', clockHour(to, sky))}.`, 'Esci prima o aspetta.'];
    case 'light':
      return [
        `Due gocce ${oclock('a', hour)}.`,
        to - from <= 2 * CONSTANTS.HOUR_MS ? 'Durano poco.' : 'Basta il cappuccio.',
      ];
    case 'fog':
      return [`Nebbia ${oclock('da', hour)}.`, isMorning ? 'Se guidi, vai piano.' : 'Meglio rientrare prima.'];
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
