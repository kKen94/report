import { CONSTANTS } from '@constants';
import type { FreeUntil, Place, Sentence, Trip } from '@models';
import { addDays, dateIn, daysBetween, inDays } from './days.helper';
import { sunOf } from './sun.helper';
import { atHour, itIs, startOf, wallClockOf } from './wall-clock.helper';
import { aboutHoursOf, shortOf } from './words.helper';

/**
 * Says how far a trip is, and what light there is there.
 *
 * @param trip - the trip.
 * @param now - the moment it is.
 * @param today - the day it is in the place of the report, as `YYYY-MM-DD`.
 * @returns the title of the page of the trips.
 */
export function tripWordsOf(trip: Trip, now: number, today: string): Sentence {
  return { lead: `${stageOf(trip, today)}.`, rest: today > trip.firstDay ? nextSunOf(trip, now) : arrivalOf(trip) };
}

/**
 * Writes what the title of the trips leaves out, for their tile.
 *
 * @param trip - the trip.
 * @param now - the moment it is.
 * @param today - the day it is in the place of the report.
 * @param timeZone - the time zone of that place.
 * @returns where one sleeps tonight, or the hour there until one is there; nothing when it is the same as here.
 */
export function tripDetailOf(trip: Trip, now: number, today: string, timeZone: string): string | undefined {
  // In the small hours the night is still the one that began the day before.
  const isEarly = wallClockOf(now, timeZone).minutes < CONSTANTS.EARLY_MINUTES;
  const night = isEarly ? addDays(today, -1) : today;
  const tonight = trip.stays.find(({ from, to }) => from <= night && night < to);
  if (tonight) return `Stanotte: ${nameOf(tonight)}`;
  const there = itIs(now, trip.place.timeZone);
  return today > trip.firstDay || there === itIs(now, timeZone) ? undefined : `Là ${there}`;
}

/**
 * Looks for the stay that is about to cost, in every trip: with more than one, the one that ends first.
 *
 * @param trips - the trips.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place of the report.
 * @returns the line that says it; nothing when none ends in the next days.
 */
export function closingStayOf(trips: readonly Trip[], now: number, timeZone: string): string | undefined {
  const [first] = trips
    .flatMap(({ place, stays }) =>
      stays.flatMap(stay => {
        const until = freeUntil(stay.cancelBy, place, now, timeZone);
        return until && until.days <= CONSTANTS.CANCEL_NOTICE_DAYS ? [{ name: nameOf(stay), ...until }] : [];
      }),
    )
    .sort((one, two) => one.end - two.end);
  return first && `${first.name}: puoi disdire gratis fino ${first.words}`;
}

/**
 * Says until when a stay can be cancelled without paying. Its last day is one there: where the clocks are ahead it is
 * over while it still goes on here, so the hour counts too. Where they are behind it is over when it is here, so that
 * the day named is the one of the booking.
 *
 * @param cancelBy - the last day; nothing when nobody has said.
 * @param place - the place of the trip.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place of the report.
 * @returns when that is; nothing once it is over.
 */
export function freeUntil(
  cancelBy: string | undefined,
  place: Place,
  now: number,
  timeZone: string,
): FreeUntil | undefined {
  if (cancelBy === undefined) return undefined;
  const { day: today } = wallClockOf(now, timeZone);
  const end = startOf(addDays(cancelBy, 1), place.timeZone);
  const days = daysBetween(today, cancelBy);
  if (end <= now || days < 0) return undefined;
  const day = days < 2 ? `a ${inDays(days)}` : dateIn(cancelBy, 'al');
  const isSooner = wallClockOf(end, timeZone).day <= cancelBy;
  return { days, end, words: isSooner ? `${day} ${atHour(end, timeZone)}` : day };
}

/**
 * @param trip - a trip.
 * @param today - the day it is.
 * @returns how far it is: `tra 19 giorni`, `si parte domani`, `giorno 2 di 6`, `ultimo giorno`.
 */
export function howFar({ firstDay, lastDay }: Trip, today: string): string {
  const days = daysBetween(today, firstDay);
  if (days > 1) return inDays(days);
  if (days >= 0) return `si parte ${inDays(days)}`;
  return today === lastDay ? 'ultimo giorno' : `giorno ${1 - days} di ${daysBetween(firstDay, lastDay) + 1}`;
}

/**
 * @param trip - a trip.
 * @param today - the day it is.
 * @returns where it is: `Lisbona tra 19 giorni`, `Lisbona, si parte domani`, `Lisbona, giorno 2 di 6`.
 */
function stageOf(trip: Trip, today: string): string {
  return `${nameOf(trip)}${daysBetween(today, trip.firstDay) > 1 ? '' : ','} ${howFar(trip, today)}`;
}

/**
 * @param trip - a trip that has not begun, or begins today.
 * @returns how long the light lasts on its first day.
 */
function arrivalOf({ firstDay, place, weather }: Trip): string {
  const sun = sunOf(firstDay, place, weather);
  if (sun === 'always') return 'Quando arrivi il sole non cala.';
  if (sun === 'never') return 'Quando arrivi il sole non sorge.';
  return `Quando arrivi il sole sta su ${aboutHoursOf((sun.set - sun.rise) / CONSTANTS.MINUTE_MS)}.`;
}

/**
 * @param trip - a trip that is going on.
 * @param now - the moment it is.
 * @returns when the sun sets there, or rises.
 */
function nextSunOf({ place, weather }: Trip, now: number): string {
  const { timeZone } = place;
  const { day } = wallClockOf(now, timeZone);
  const before = sunOf(addDays(day, -1), place, weather);
  if (typeof before !== 'string' && now < before.set) return `Il sole cala ${atHour(before.set, timeZone)}.`;
  const sun = sunOf(day, place, weather);
  if (sun === 'always') return 'Oggi il sole non cala.';
  if (sun === 'never') return 'Oggi il sole non sorge.';
  if (now < sun.rise) return `Il sole sorge ${atHour(sun.rise, timeZone)}.`;
  if (now < sun.set) return `Il sole cala ${atHour(sun.set, timeZone)}.`;
  const next = sunOf(addDays(day, 1), place, weather);
  return typeof next === 'string' ? 'Per oggi il sole è calato.' : `Domani sorge ${atHour(next.rise, timeZone)}.`;
}

/**
 * @param thing - a trip, or a place to sleep.
 * @returns its name, short enough for a sentence.
 */
function nameOf({ name }: { name: string }): string {
  return shortOf(name, CONSTANTS.AGENDA.TITLE_LETTERS);
}
