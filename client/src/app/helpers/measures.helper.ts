import { CONSTANTS } from '@constants';
import type { Measure, Weather, WeatherDay, WeatherHour } from '@models';
import { daysBetween, inDays } from './days.helper';
import { moonAgeAt, moonNameOf, nextFullMoonAfter } from './moon.helper';
import { lightAt, wayAt, weatherDayAt } from './sky.helper';
import { wallClockOf } from './wall-clock.helper';
import { lightOf } from './weather-facts.helper';
import { weatherHourAt } from './weather-hours.helper';
import { amountOf, dampWordOf, raysWordOf, windNameOf } from './weather-words.helper';
import { capitalOf } from './words.helper';

/**
 * Lists what the weather measures at a moment, each with what its drawing shows.
 *
 * @param weather - the weather.
 * @param instant - the moment.
 * @param timeZone - the time zone of the place.
 * @returns the measures; without the ones nobody knows then.
 */
export function measuresOf(weather: Weather, instant: number, timeZone: string): Measure[] {
  const hour = weatherHourAt(weather, instant);
  const day = weatherDayAt(weather, instant);
  return [
    hour && windOf(hour),
    hour && fallOf(hour),
    hour && dampOf(hour),
    hour && raysOf(hour),
    day && sunOf(day, instant, timeZone),
    moonOf(instant, timeZone),
  ].filter(measure => measure !== undefined);
}

/**
 * @param hour - an hour of weather.
 * @returns how fast the wind blows, and where from.
 */
function windOf({ wind, windFrom }: WeatherHour): Measure | undefined {
  if (wind === undefined) return undefined;
  const from = windFrom === undefined ? '' : ` ${windNameOf(windFrom)}`;
  const text = wind === 0 ? 'nemmeno un filo' : `vento${from}`;
  return { kind: 'wind', name: 'Vento', title: `${wind} km/h`, text, from: windFrom };
}

/**
 * @param hour - an hour of weather.
 * @returns how likely it is that something falls, and how much.
 */
function fallOf({ condition, chance, rain, snow }: WeatherHour): Measure | undefined {
  if (chance === undefined) return undefined;
  const { FALLS, LEAST_CHANCE } = CONSTANTS.WEATHER;
  const isSnow = condition === 'snow';
  const { name, unit, may } = isSnow ? FALLS.snow : FALLS.rain;
  const amount = (isSnow ? snow : rain) ?? 0;
  const dry = chance < LEAST_CHANCE ? 'resta asciutto' : may;
  const text = amount > 0 ? `${amountOf(amount)} ${unit} di ${name}` : dry;
  return { kind: 'falls', name: capitalOf(name), title: `${chance}%`, text, share: chance };
}

/**
 * @param hour - an hour of weather.
 * @returns how damp the air is.
 */
function dampOf({ humidity }: WeatherHour): Measure | undefined {
  if (humidity === undefined) return undefined;
  const text = dampWordOf(humidity);
  return { kind: 'humidity', name: 'Umidità', title: `${humidity}%`, text, share: humidity };
}

/**
 * @param hour - an hour of weather.
 * @returns how strong the sun is.
 */
function raysOf({ uv }: WeatherHour): Measure | undefined {
  if (uv === undefined) return undefined;
  return { kind: 'rays', name: 'Raggi del sole', title: `UV ${uv}`, text: raysWordOf(uv), index: uv };
}

/**
 * @param day - the day of the moment.
 * @param instant - the moment.
 * @param timeZone - the time zone of the place.
 * @returns how long the light lasts that day, and where the sun is. The line of the day has the two hours at its ends.
 */
function sunOf(day: WeatherDay, instant: number, timeZone: string): Measure {
  const { title, detail } = lightOf(day.sun, timeZone);
  const text = typeof day.sun === 'string' ? detail : 'di luce';
  const way = lightAt(day.sun, instant) === 'night' ? undefined : wayAt(day, instant);
  return { kind: 'sun', name: 'Sole', title, text, way };
}

/**
 * @param instant - the moment.
 * @param timeZone - the time zone of the place.
 * @returns the phase of the moon, and how far the full one is: while it is full, the next.
 */
function moonOf(instant: number, timeZone: string): Measure {
  const { DAY_MS, MOON } = CONSTANTS;
  const age = moonAgeAt(instant);
  const isFull = Math.abs(age - 180) <= MOON.HALF_DAY;
  const full = nextFullMoonAfter(isFull ? instant + DAY_MS : instant);
  const days = daysBetween(wallClockOf(instant, timeZone).day, wallClockOf(full, timeZone).day);
  return {
    kind: 'moon',
    name: 'Luna',
    title: moonNameOf(age),
    text: `${isFull ? 'la prossima' : 'piena'} ${inDays(days)}`,
  };
}
