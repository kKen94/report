import { CONSTANTS } from '@constants';
import type { Report, Trip, TripsPage, TripsTile } from '@models';
import { zoneOf } from './report.helper';
import { sunWayAt } from './sun.helper';
import { dayRowsOf } from './today-rows.helper';
import { lightRowsOf } from './trip-light.helper';
import { tripSectionsOf } from './trip-rows.helper';
import { tripLineOf, tripWordsOf } from './trip-words.helper';
import { sinceWhen, wallClockOf } from './wall-clock.helper';

/**
 * Makes the page of the trips, which is of the next one, or of the one going on.
 *
 * @param report - the report.
 * @param now - the moment it is.
 * @returns the page; without trips, how to tell one.
 */
export function tripsPageOf(report: Report, now: number): TripsPage {
  const timeZone = zoneOf(report);
  const { day: today } = wallClockOf(now, timeZone);
  const [trip, ...later] = tripsLeft(report, today);
  if (!trip) {
    const nothing = { lights: [], updated: undefined, hint: undefined, days: [], note: undefined, sections: [] };
    return { words: CONSTANTS.NO_TRIP, way: wayHere(report, now), ...nothing };
  }
  const { place, weather, firstDay, lastDay } = trip;
  const isThere = today >= firstDay && report.place?.id !== place.id;
  return {
    words: tripWordsOf(trip, now, today),
    way: sunWayAt(now, place, weather),
    lights: lightRowsOf(report, trip, now),
    updated: weather && `Aggiornato ${sinceWhen(weather.readAt, now, timeZone)}`,
    hint: isThere ? `Quando arrivi scegli ${place.name} nelle impostazioni: le ore diventano quelle di là.` : undefined,
    days: weather ? dayRowsOf(weather, now).filter(({ day }) => day >= firstDay && day <= lastDay) : [],
    note: trip.note,
    sections: tripSectionsOf(report, [trip, ...later], now, today, timeZone),
  };
}

/**
 * Makes the tile of the trips.
 *
 * @param report - the report.
 * @param now - the moment it is.
 * @returns the line, and where the sun is there.
 */
export function tripsTileOf(report: Report, now: number): TripsTile {
  const timeZone = zoneOf(report);
  const { day: today } = wallClockOf(now, timeZone);
  const [trip] = tripsLeft(report, today);
  if (!trip) return { line: 'Nessun viaggio in vista', way: wayHere(report, now) };
  return { line: tripLineOf(trip, now, today, timeZone), way: sunWayAt(now, trip.place, trip.weather) };
}

/**
 * @param report - the report.
 * @param today - the day it is.
 * @returns the trips that are not over: a report read days later may have one that is.
 */
function tripsLeft({ trips }: Report, today: string): Trip[] {
  return trips.filter(({ lastDay }) => lastDay >= today);
}

/**
 * @param report - the report.
 * @param now - the moment it is.
 * @returns where the sun is here; the middle of its way, until somebody says where here is.
 */
function wayHere({ place, weather }: Report, now: number): number | undefined {
  return place ? sunWayAt(now, place, weather) : 0.5;
}
