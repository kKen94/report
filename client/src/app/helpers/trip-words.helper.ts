import { CONSTANTS } from '@constants';
import type { Sentence, Trip } from '@models';
import { addDays, dateIn, daysBetween, inDays } from './days.helper';
import { sunOf } from './sun.helper';
import { atHour, itIs, wallClockOf } from './wall-clock.helper';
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
 * Writes the line on the tile of the trips: a stay that is about to cost, or how far the trip is and what helps today.
 *
 * @param trip - the trip.
 * @param now - the moment it is.
 * @param today - the day it is in the place of the report.
 * @param timeZone - the time zone of that place.
 * @returns the line.
 */
export function tripLineOf(trip: Trip, now: number, today: string, timeZone: string): string {
  const closing = trip.stays.find(({ cancelBy }) => {
    const days = cancelBy === undefined ? -1 : daysBetween(today, cancelBy);
    return days >= 0 && days <= CONSTANTS.CANCEL_NOTICE_DAYS;
  });
  if (closing?.cancelBy !== undefined) {
    return `${nameOf(closing)}: puoi disdire gratis fino ${untilDay(closing.cancelBy, today)}`;
  }
  const stage = stageOf(trip, today);
  if (today <= trip.firstDay) {
    const there = itIs(now, trip.place.timeZone);
    return there === itIs(now, timeZone) ? stage : `${stage}. Là ${there}`;
  }
  const tonight = trip.stays.find(({ from, to }) => from <= today && today < to);
  return tonight ? `${stage}. Stanotte: ${nameOf(tonight)}` : stage;
}

/**
 * @param day - the last day of something, today or later.
 * @param today - the day it is.
 * @returns it after «fino»: `a oggi`, `a domani`, `al 1° febbraio`.
 */
export function untilDay(day: string, today: string): string {
  const days = daysBetween(today, day);
  return days < 2 ? `a ${inDays(days)}` : dateIn(day, 'al');
}

/**
 * @param trip - a trip.
 * @param today - the day it is.
 * @returns where it is: `Lisbona tra 19 giorni`, `Lisbona, si parte domani`, `Lisbona, giorno 2 di 6`.
 */
function stageOf(trip: Trip, today: string): string {
  const name = nameOf(trip);
  const days = daysBetween(today, trip.firstDay);
  if (days > 1) return `${name} ${inDays(days)}`;
  if (days >= 0) return `${name}, si parte ${inDays(days)}`;
  if (today === trip.lastDay) return `${name}, ultimo giorno`;
  return `${name}, giorno ${1 - days} di ${daysBetween(trip.firstDay, trip.lastDay) + 1}`;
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
