import { CONSTANTS, PAUSES } from '@constants';
import type { Report, Trip, TripsPage, TripsTile } from '@models';
import { zoneOf } from './report.helper';
import { sunWayAt } from './sun.helper';
import { lightRowsOf } from './trip-light.helper';
import { tripSectionsOf } from './trip-rows.helper';
import { closingStayOf, tripDetailOf, tripWordsOf } from './trip-words.helper';
import { sinceWhen, wallClockOf } from './wall-clock.helper';
import { dayRowsOf } from './weather-days.helper';

/**
 * Makes the page of the trips, which is of the next one, or of the one going on.
 *
 * @param report - the report.
 * @param now - the moment it is.
 * @param isFollowed - whether the report goes where this device is, by itself.
 * @returns the page; without trips, how to tell one, or why nobody can write them yet.
 */
export function tripsPageOf(report: Report, now: number, isFollowed: boolean): TripsPage {
  const timeZone = zoneOf(report);
  const { day: today } = wallClockOf(now, timeZone);
  const [trip, ...later] = tripsLeft(report, today);
  if (!trip) {
    const nothing = {
      lights: [],
      updated: undefined,
      stations: undefined,
      hint: undefined,
      days: [],
      note: undefined,
      sections: [],
    };
    const pause = report.hasAssistant ? undefined : PAUSES.TRIPS;
    return { words: pause?.words ?? CONSTANTS.NO_TRIP, pause, way: wayHere(report, now), ...nothing };
  }
  const { place, weather, firstDay, lastDay } = trip;
  const isElsewhere = !isFollowed && today >= firstDay && report.place?.timeZone !== place.timeZone;
  return {
    words: tripWordsOf(trip, now, today),
    pause: undefined,
    way: sunWayAt(now, place, weather),
    lights: lightRowsOf(report, trip, now),
    updated: weather && `Aggiornato ${sinceWhen(weather.readAt, now, timeZone)}`,
    stations: weather?.stations,
    hint: isElsewhere ? CONSTANTS.ARRIVAL_HINT : undefined,
    days: weather ? dayRowsOf(weather, now, place.timeZone).filter(({ day }) => day >= firstDay && day <= lastDay) : [],
    note: trip.note,
    sections: tripSectionsOf(report, [trip, ...later], now, today, timeZone),
  };
}

/**
 * Makes the tile of the trips.
 *
 * @param report - the report.
 * @param now - the moment it is.
 * @returns how far the next trip is, and where the sun is there.
 */
export function tripsTileOf(report: Report, now: number): TripsTile {
  const timeZone = zoneOf(report);
  const { day: today } = wallClockOf(now, timeZone);
  const trips = tripsLeft(report, today);
  const [trip] = trips;
  if (!trip) {
    const words = report.hasAssistant ? CONSTANTS.NO_TRIP : CONSTANTS.PAUSED_WORDS;
    return { words, details: [], way: wayHere(report, now) };
  }
  // What is about to cost comes before the rest.
  const detail = closingStayOf(trips, now, timeZone) ?? tripDetailOf(trip, now, today, timeZone);
  return {
    // The second half is for the title of the page: over the drawing of the tile there is no room for it.
    words: { lead: tripWordsOf(trip, now, today).lead, rest: '' },
    details: detail === undefined ? [] : [detail],
    way: sunWayAt(now, trip.place, trip.weather),
  };
}

/**
 * @param report - the report.
 * @param today - the day it is.
 * @returns the trips that are not over, the nearest first: a report read days later may have one that is. Of two that go
 * on together the one begun last is where the person is: a few days away, in a longer trip.
 */
function tripsLeft({ trips }: Report, today: string): Trip[] {
  const left = trips
    .filter(({ lastDay }) => lastDay >= today)
    .sort((one, two) => one.firstDay.localeCompare(two.firstDay));
  const begun = left.filter(({ firstDay }) => firstDay <= today);
  return [...begun.reverse(), ...left.filter(({ firstDay }) => firstDay > today)];
}

/**
 * @param report - the report.
 * @param now - the moment it is.
 * @returns where the sun is here; the middle of its way, until somebody says where here is.
 */
function wayHere({ place, weather }: Report, now: number): number | undefined {
  return place ? sunWayAt(now, place, weather) : 0.5;
}
