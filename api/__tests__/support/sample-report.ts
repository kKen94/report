import type { Appointment, Deadline, Parcel, Report, ReportTrip } from '@models';
import { BOOTS } from '../mocks/parcel.mock.ts';
import { TOWN } from '../mocks/place.mock.ts';
import { NEW_TRIP } from '../mocks/trip.mock.ts';
import { at, sampleWeather } from './sample-weather.ts';

/**
 * @param title - its title.
 * @param from - when it starts, in hours from the first midnight of the samples.
 * @param to - when it ends.
 * @returns an appointment with an hour.
 */
export function appointment(title: string, from: number, to = from + 1): Appointment {
  return { id: `calendar/${title}`, title, where: null, allDay: false, start: at(from), end: at(to) };
}

/**
 * @param title - its title.
 * @param day - its day.
 * @returns an appointment of a whole day.
 */
export function wholeDay(title: string, day = '2027-01-04'): Appointment {
  return { id: `calendar/${title}`, title, where: null, allDay: true, firstDay: day, lastDay: day };
}

/**
 * @param changes - what is not the usual.
 * @returns a deadline of the first day of the samples, still to do.
 */
export function sampleDeadline(changes: Partial<Deadline> = {}): Deadline {
  return { id: 1, title: 'Pagare il bollo', day: '2027-01-04', note: null, doneAt: null, ...changes };
}

/**
 * @param changes - what is not the usual.
 * @returns a parcel on its way, of which nobody knows when it arrives.
 */
export function sampleParcel(changes: Partial<Parcel> = {}): Parcel {
  return { id: 1, ...BOOTS, ...changes };
}

/**
 * @param changes - what is not the usual.
 * @returns a trip a month after the first day of the samples, with two places to sleep; the weather there is not known.
 */
export function sampleTrip(changes: Partial<ReportTrip> = {}): ReportTrip {
  return { id: 1, ...NEW_TRIP, weather: null, ...changes };
}

/**
 * @param changes - what is not the usual: nobody has an appointment, nothing is due nor on its way, nobody is leaving,
 * nobody watches the services at home, there are no sites to read, no story is saved, and no assistant is connected.
 * @returns the report of seven in the morning of the first day, with a calendar that has just been read.
 */
export function sampleReport(changes: Partial<Report> = {}): Report {
  return {
    writtenAt: at(7),
    place: TOWN,
    recentPlaces: [],
    weather: sampleWeather(),
    calendars: [{ key: 'home', name: 'Casa', readAt: at(6.9) }],
    days: [],
    deadlines: [],
    parcels: [],
    trips: [],
    house: null,
    news: null,
    savedStories: [],
    assistant: false,
    ...changes,
  };
}
