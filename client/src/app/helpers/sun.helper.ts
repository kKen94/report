import { CONSTANTS } from '@constants';
import type { Place, SunHours, Weather } from '@models';
import { addDays, daysBetween } from './days.helper';
import { lightAt, wayAt } from './sky.helper';
import { wallClockOf } from './wall-clock.helper';

/**
 * Says when the sun rises and sets on any day, in any place: the forecast reaches a week, a trip is further, and a phone
 * may have no network. It is NOAA's short formula: over a year it stays within three minutes of Open-Meteo's, up to 60
 * degrees from the equator.
 *
 * @param day - the day there, as `YYYY-MM-DD`.
 * @param place - the place.
 * @returns the sunrise and the sunset; `always` or `never` up, on some days near the poles.
 */
export function sunOn(day: string, { latitude, longitude, timeZone }: Place): SunHours {
  const { DAY_MS, MINUTE_MS } = CONSTANTS;
  const { cos, sin, tan, acos, PI } = Math;
  const midnight = Date.parse(`${day}T00:00:00Z`);
  // How far the earth is on its orbit, from the first of January.
  const orbit = (2 * PI * ((midnight - Date.parse(`${day.slice(0, 4)}-01-01T00:00:00Z`)) / DAY_MS + 0.5)) / 365;
  // How far a sundial is from a clock, in minutes.
  const equation =
    229.18 *
    (0.000075 + 0.001868 * cos(orbit) - 0.032077 * sin(orbit) - 0.014615 * cos(2 * orbit) - 0.040849 * sin(2 * orbit));
  // How far the sun is from the equator, in radians.
  const height =
    0.006918 -
    0.399912 * cos(orbit) +
    0.070257 * sin(orbit) -
    0.006758 * cos(2 * orbit) +
    0.000907 * sin(2 * orbit) -
    0.002697 * cos(3 * orbit) +
    0.00148 * sin(3 * orbit);
  const north = (latitude * PI) / 180;
  // The sun's edge is seen when its middle is 0.833 degrees under the horizon: the air bends the light.
  const reach = cos((90.833 * PI) / 180) / (cos(north) * cos(height)) - tan(north) * tan(height);
  if (reach > 1) return 'never';
  if (reach < -1) return 'always';
  const noon = midnight + (720 - 4 * longitude - equation) * MINUTE_MS;
  // Next to the date line the noon found can be the one of the day before there, or of the day after.
  const own = noon + daysBetween(wallClockOf(noon, timeZone).day, day) * DAY_MS;
  // The earth turns by a degree in four minutes.
  const half = 4 * ((acos(reach) * 180) / PI) * MINUTE_MS;
  return { rise: own - half, set: own + half };
}

/**
 * @param day - the day there, as `YYYY-MM-DD`.
 * @param place - the place.
 * @param weather - its weather, when it is known.
 * @returns the sunrise and the sunset, as the forecast gives them, or as they are computed for a day it does not reach.
 */
export function sunOf(day: string, place: Place, weather: Weather | undefined): SunHours {
  return weather?.days.find(each => each.day === day)?.sun ?? sunOn(day, place);
}

/**
 * Says where the sun is in the sky of a place.
 *
 * @param instant - the moment.
 * @param place - the place.
 * @param weather - its weather, when it is known.
 * @returns how far it is on its way, from 0 to 1; nothing by night.
 */
export function sunWayAt(instant: number, place: Place, weather: Weather | undefined): number | undefined {
  const { day, minutes } = wallClockOf(instant, place.timeZone);
  // In a summer far north the sun sets after midnight: until then it is still the one of the day before.
  const before = sunOf(addDays(day, -1), place, weather);
  const isBefore = typeof before !== 'string' && instant <= before.set + CONSTANTS.SKY.TWILIGHT_MS;
  const sun = isBefore ? before : sunOf(day, place, weather);
  if (lightAt(sun, instant) === 'night') return undefined;
  return wayAt({ from: instant - minutes * CONSTANTS.MINUTE_MS, sun }, instant);
}
