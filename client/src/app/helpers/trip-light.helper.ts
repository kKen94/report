import { CONSTANTS } from '@constants';
import type { LightRow, Place, Report, Trip, Weather } from '@models';
import { addDays, daysBetween } from './days.helper';
import { kilometresBetween } from './distance.helper';
import { sunOf } from './sun.helper';
import { atHour, hourOf, wallClockOf } from './wall-clock.helper';
import { weatherAt } from './weather-reading.helper';
import { capitalOf, lengthOf } from './words.helper';

/**
 * Puts the light of the day here next to the one there.
 *
 * @param report - the report.
 * @param trip - the trip.
 * @param now - the moment it is.
 * @returns the place of the report and the one of the trip; one alone when they are the same, or as good as the same, or
 * nobody knows where here is.
 */
export function lightRowsOf({ place: here, weather }: Report, trip: Trip, now: number): LightRow[] {
  const there = lightRowOf(trip.place, trip.weather, now);
  if (here === undefined || kilometresBetween(here, trip.place) < CONSTANTS.SAME_LIGHT_KM) return [there];
  const apart = apartOf(here.timeZone, trip.place.timeZone, now);
  const detail = [there.detail, apart].filter(part => part !== '').join(', ');
  return [lightRowOf(here, weather, now), { ...there, detail }];
}

/**
 * @param place - a place.
 * @param weather - its weather, when it is known.
 * @param now - the moment it is.
 * @returns the light of the day there.
 */
function lightRowOf(place: Place, weather: Weather | undefined, now: number): LightRow {
  const { id, name, timeZone } = place;
  const { day, minutes } = wallClockOf(now, timeZone);
  const sun = sunOf(day, place, weather);
  const spells = spellsOf(day, place, weather);
  const row = {
    id,
    name: capitalOf(name),
    hour: hourOf(now, timeZone),
    at: shareOf(minutes),
    detail: weatherAt(weather, now),
    spells,
  };
  if (sun === 'always') return { ...row, length: 'Il sole non cala', label: 'Luce tutto il giorno' };
  if (sun === 'never') return { ...row, length: 'Il sole non sorge', label: 'Buio tutto il giorno' };
  return {
    ...row,
    length: `${lengthOf(Math.round((sun.set - sun.rise) / CONSTANTS.MINUTE_MS))} di luce`,
    label: `Il sole sorge ${atHour(sun.rise, timeZone)} e cala ${atHour(sun.set, timeZone)}`,
  };
}

/**
 * Says where the light falls on the bar of a day. In a summer far north the sun of the day before is still up after
 * midnight, and where the clocks are behind the sun the one of the day after can be up before it.
 *
 * @param day - the day there, as `YYYY-MM-DD`.
 * @param place - the place.
 * @param weather - its weather, when it is known.
 * @returns its spells, from a midnight to the next one; none when the sun does not rise.
 */
function spellsOf(day: string, place: Place, weather: Weather | undefined): LightRow['spells'] {
  return CONSTANTS.SUNS_OF_A_DAY.flatMap(offset => {
    const sun = sunOf(addDays(day, offset), place, weather);
    if (typeof sun === 'string') return sun === 'always' && offset === 0 ? [{ from: 0, size: 100 }] : [];
    const [from, to] = [sun.rise, sun.set].map(instant => {
      const clock = wallClockOf(instant, place.timeZone);
      return Math.min(100, Math.max(0, shareOf(daysBetween(day, clock.day) * CONSTANTS.DAY_MINUTES + clock.minutes)));
    }) as [number, number];
    return from < to ? [{ from, size: to - from }] : [];
  });
}

/**
 * @param minutes - minutes since midnight.
 * @returns them in hundredths of a day.
 */
function shareOf(minutes: number): number {
  return (minutes / CONSTANTS.DAY_MINUTES) * 100;
}

/**
 * @param here - a time zone.
 * @param there - another one.
 * @param now - the moment it is.
 * @returns how far the clocks there are from the ones here: `2 ore indietro`; nothing when they say the same.
 */
function apartOf(here: string, there: string, now: number): string {
  const [one, two] = [wallClockOf(now, here), wallClockOf(now, there)];
  const minutes = daysBetween(one.day, two.day) * CONSTANTS.DAY_MINUTES + two.minutes - one.minutes;
  if (minutes === 0) return '';
  return `${lengthOf(Math.abs(minutes))} ${minutes > 0 ? 'avanti' : 'indietro'}`;
}
