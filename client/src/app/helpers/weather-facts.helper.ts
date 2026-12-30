import { CONSTANTS } from '@constants';
import type { InfoRow, SunHours, WeatherFall, WeatherHour } from '@models';
import { atHour } from './wall-clock.helper';
import { amountOf, dampWordOf, raysWordOf, totalOf, windNameOf } from './weather-words.helper';
import { capitalOf, degreesOf, lengthOf } from './words.helper';

/**
 * Says what there is to know of a day of weather: what falls and when, the wind, how it feels, and the light.
 *
 * @param hours - its hours.
 * @param sun - when the sun rises and sets.
 * @param timeZone - the time zone of the place.
 * @returns a row for each thing; none for what nobody knows, and none at all without the hours.
 */
export function factsOf(hours: readonly WeatherHour[], sun: SunHours, timeZone: string): InfoRow[] {
  if (hours.length === 0) return [];
  const light = { id: 'light', icon: 'horizon', ...lightOf(sun, timeZone) } as const;
  return [...fallsOf(hours, timeZone), windOf(hours), feelsOf(hours), dampOf(hours), raysOf(hours), light].filter(
    fact => fact !== undefined,
  );
}

/**
 * Says how long the light lasts on a day.
 *
 * @param sun - when the sun rises and sets.
 * @param timeZone - the time zone of the place.
 * @returns how long, and from when to when.
 */
export function lightOf(sun: SunHours, timeZone: string): Pick<InfoRow, 'title' | 'detail'> {
  if (sun === 'always') return { title: 'Sempre giorno', detail: 'il sole non cala' };
  if (sun === 'never') return { title: 'Sempre notte', detail: 'il sole non sorge' };
  return {
    title: lengthOf(Math.round((sun.set - sun.rise) / CONSTANTS.MINUTE_MS)),
    detail: `di luce, ${betweenHours(sun.rise, sun.set, timeZone)}`,
  };
}

/**
 * @param hours - the hours of a day.
 * @param timeZone - the time zone of the place.
 * @returns how much rain falls and when, and how much snow; or that nothing does.
 */
function fallsOf(hours: readonly WeatherHour[], timeZone: string): InfoRow[] {
  const { FALLS, LEAST_CHANCE } = CONSTANTS.WEATHER;
  const rows = Object.values(FALLS).flatMap(fall => fallOf(fall, hours, timeZone) ?? []);
  if (rows.length > 0) return rows;
  const chance = Math.max(...hours.map(hour => hour.chance ?? 0));
  const detail = chance < LEAST_CHANCE ? 'resta asciutto' : `probabilità fino al ${chance}%`;
  return [{ id: 'dry', icon: 'umbrella', title: 'Niente pioggia', detail }];
}

/**
 * @param fall - something that can fall.
 * @param hours - the hours of a day.
 * @param timeZone - the time zone of the place.
 * @returns how much of it falls and when; nothing when it does not.
 */
function fallOf(fall: WeatherFall, hours: readonly WeatherHour[], timeZone: string): InfoRow | undefined {
  const { id, icon, name, unit, conditions } = fall;
  const wet = hours.filter(({ condition }) => conditions.includes(condition));
  if (wet.length === 0) return undefined;
  const starts = wet.map(({ from }) => from);
  const start = Math.min(...starts);
  const end = Math.max(...starts) + CONSTANTS.HOUR_MS;
  const isBroken = wet.length < (end - start) / CONSTANTS.HOUR_MS;
  const when =
    wet.length === hours.length
      ? 'tutto il giorno'
      : `${isBroken ? 'a tratti, ' : ''}${betweenHours(start, end, timeZone)}`;
  const hasStorm = wet.some(({ condition }) => condition === 'storm');
  const words = { id, icon: hasStorm ? 'storm' : icon, detail: `${when}${hasStorm ? ', con temporali' : ''}` } as const;
  const total = totalOf(wet, id);
  // A few drops are less than what is measured.
  if (total === undefined || total < 0.1) return { ...words, title: capitalOf(name) };
  return { ...words, title: `${amountOf(total)} ${unit}`, detail: `di ${name}, ${words.detail}` };
}

/**
 * @param hours - the hours of a day.
 * @returns how strong the wind gets, where it comes from then, and its strongest gust.
 */
function windOf(hours: readonly WeatherHour[]): InfoRow | undefined {
  const [strongest] = hours.filter(({ wind }) => wind !== undefined).sort((one, two) => windIn(two) - windIn(one));
  if (strongest === undefined) return undefined;
  const wind = windIn(strongest);
  const gusts = Math.max(...hours.map(hour => hour.gusts ?? 0));
  const from = strongest.windFrom === undefined ? [] : [windNameOf(strongest.windFrom)];
  return {
    id: 'wind',
    icon: 'wind',
    title: `Fino a ${wind} km/h`,
    detail: [...from, ...(gusts > wind ? [`raffiche a ${gusts}`] : [])].join(', '),
  };
}

/**
 * @param hour - an hour of weather.
 * @returns how fast its wind blows, in kilometres an hour; none for one nobody knows.
 */
function windIn({ wind = 0 }: WeatherHour): number {
  return wind;
}

/**
 * @param hours - the hours of a day.
 * @returns between which temperatures it feels.
 */
function feelsOf(hours: readonly WeatherHour[]): InfoRow | undefined {
  const known = hours.map(({ feels }) => feels).filter(each => each !== undefined);
  if (known.length === 0) return undefined;
  const title = `Da ${degreesOf(Math.min(...known))} a ${degreesOf(Math.max(...known))}`;
  return { id: 'feels', icon: 'thermometer', title, detail: 'come si sentono fuori' };
}

/**
 * @param hours - the hours of a day.
 * @returns how damp the air is, from its first hour to the last one.
 */
function dampOf(hours: readonly WeatherHour[]): InfoRow | undefined {
  const known = hours.map(({ humidity }) => humidity).filter(each => each !== undefined);
  if (known.length === 0) return undefined;
  const mean = Math.round(known.reduce((sum, each) => sum + each, 0) / known.length);
  return { id: 'damp', icon: 'droplet', title: `Umidità ${mean}%`, detail: dampWordOf(mean) };
}

/**
 * @param hours - the hours of a day.
 * @returns how strong the sun gets.
 */
function raysOf(hours: readonly WeatherHour[]): InfoRow | undefined {
  const known = hours.map(({ uv }) => uv).filter(each => each !== undefined);
  if (known.length === 0) return undefined;
  const index = Math.max(...known);
  return { id: 'rays', icon: 'sun', title: `UV ${index}`, detail: raysWordOf(index) };
}

/**
 * @param from - a moment.
 * @param to - a later one.
 * @param timeZone - the time zone of the place.
 * @returns the two: `dalle 8 alle 13`, `da mezzanotte all’una`.
 */
function betweenHours(from: number, to: number, timeZone: string): string {
  return `d${atHour(from, timeZone)} ${atHour(to, timeZone)}`;
}
