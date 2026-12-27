import { CONSTANTS } from '@constants';
import type { Moment, Sky, SunLight, WeatherHour } from '@models';
import { clockHour, oclock } from './hour-words.helper.ts';
import { outlook } from './outlook.helper.ts';

/**
 * Says how the sky is when nothing falls: by day until when there is sun, by night how it is and how tomorrow is.
 *
 * @param now - the moment.
 * @param sky - the rest of the sky.
 * @returns the two halves of the sentence.
 */
export function quietSky(now: Moment, sky: Sky): [string, string] {
  const { day, at, hour } = now;
  if (day.daylight !== 'sun') {
    const isOpen = isSunny(sky.hours.findLast(({ from }) => from.getTime() <= at)?.condition);
    return day.daylight === 'always'
      ? ['Oggi il sole non tramonta.', isOpen ? 'E il cielo è pulito.' : 'Ma ci sono le nuvole.']
      : ['Oggi il sole non sorge.', isOpen ? 'Ma il cielo è pulito.' : 'E ci sono le nuvole.'];
  }
  const isBeforeDay = hour < CONSTANTS.HEADLINES.EARLY_HOUR && at < day.sunrise.getTime();
  if (!isBeforeDay && at < day.sunset.getTime()) return daySky(now, day, sky);

  const { NIGHT_MS, DAWN_FROST_MS } = CONSTANTS.HEADLINES;
  const end = isBeforeDay ? day.sunrise.getTime() + DAWN_FROST_MS : at + NIGHT_MS;
  const isFreezing = sky.hours.some(({ from, temperature }) => {
    const start = from.getTime();
    return start + CONSTANTS.HOUR_MS > at && start < end && temperature !== null && temperature <= 0;
  });
  return [isFreezing ? 'Stanotte si gela.' : nightSky(at, sky), outlook(now, sky)];
}

/**
 * Says how the sky is for most of the night, and not in the hour that is passing: read in the evening, it is about when
 * people look up, or sleep.
 *
 * @param at - a moment of the night, in milliseconds since 1970.
 * @param sky - the hours.
 * @returns the first half of the sentence.
 */
function nightSky(at: number, sky: Sky): string {
  const left = sky.hours.filter(({ from }) => from.getTime() + CONSTANTS.HOUR_MS > at);
  // By the clock, and not so many hours after midnight: a night the clocks change in is an hour longer, or shorter.
  const morning = left.findIndex(
    ({ from }) => from.getTime() > at && clockHour(from.getTime(), sky) === CONSTANTS.HEADLINES.EARLY_HOUR,
  );
  const night = morning === -1 ? left : left.slice(0, morning);
  const isMost = (...kinds: WeatherHour['condition'][]): boolean =>
    night.length > 0 && night.filter(({ condition }) => kinds.includes(condition)).length * 2 >= night.length;
  if (isMost('clear')) return 'Cielo pulito stanotte.';
  return isMost('clear', 'partly') ? 'Notte quasi serena.' : 'Notte nuvolosa.';
}

/**
 * Says until when the sun, or the grey, lasts: a change of a single hour is not worth a word.
 *
 * @param now - a moment of the day; before the sunrise it is about the day that is about to begin.
 * @param light - when the sun rises and sets.
 * @param sky - the rest of the sky.
 * @returns the two halves of the sentence.
 */
function daySky({ at, midnight, day: { high } }: Moment, light: SunLight, sky: Sky): [string, string] {
  const sunset = light.sunset.getTime();
  const from = Math.max(at, light.sunrise.getTime());
  const left = sky.hours.filter(hour => hour.from.getTime() + CONSTANTS.HOUR_MS > from && hour.from.getTime() < sunset);
  const isSunnyNow = isSunny(left[0]?.condition);
  const change = left.find(({ condition }, index) => {
    const next = left[index + 1];
    return isSunny(condition) !== isSunnyNow && next !== undefined && isSunny(next.condition) !== isSunnyNow;
  });
  if (change) {
    const until = `fino ${oclock('a', clockHour(change.from.getTime(), sky))}`;
    return isSunnyNow ? [`Sole ${until}.`, 'Poi si copre.'] : [`Grigio ${until}.`, 'Poi esce il sole.'];
  }
  if (!isSunnyNow) {
    // The rain of the evening waits for the afternoon to have the first half, but the umbrella is about the whole day.
    const evening = sky.spells.find(({ kind, from: start }) => kind !== 'fog' && start > at && start < midnight);
    if (evening === undefined) return ['Grigio ma asciutto.', 'Niente ombrello.'];
    return ['Grigio ma asciutto.', evening.kind === 'light' ? 'Stasera due gocce.' : 'Stasera piove.'];
  }
  const clock = new Intl.DateTimeFormat(CONSTANTS.LOCALE, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: sky.timeZone,
  });
  const end = clock.format(sunset);
  if (sunset - at <= CONSTANTS.HEADLINES.LAST_LIGHT_MS) return ['Esci adesso,', `il sole cala alle ${end}.`];
  const isClear = left.every(({ condition }) => condition === 'clear');
  return [isClear ? `Sole fino alle ${end}.` : 'Sole e qualche nuvola.', adviceFor(high)];
}

/**
 * @param high - the high of the day, in degrees; `null` when nobody knows it.
 * @returns what to wear, or where to stay, on a day in the sun.
 */
function adviceFor(high: number | null): string {
  const { CLOTHES, HOT, MILD } = CONSTANTS.HEADLINES;
  return CLOTHES.find(({ under }) => (high ?? MILD) < under)?.say ?? HOT;
}

/**
 * @param condition - the condition of an hour, if it is known.
 * @returns whether the sun gets through.
 */
export function isSunny(condition: WeatherHour['condition'] | undefined): boolean {
  return condition === 'clear' || condition === 'partly' || condition === 'shower';
}

/**
 * @param hour - an hour of the clock.
 * @returns whether what to do then is about the next day, because this one is over.
 */
export function isLate(hour: number): boolean {
  return hour >= CONSTANTS.HEADLINES.LATE_HOUR || hour < CONSTANTS.HEADLINES.EARLY_HOUR;
}

/**
 * @param now - a moment.
 * @returns whether the day is over, and it is not midnight yet: from the sunset or, in summer, from eight.
 */
export function isDark({ at, hour, day }: Moment): boolean {
  return hour >= CONSTANTS.HEADLINES.LATE_HOUR || (day.daylight === 'sun' && at >= day.sunset.getTime());
}
