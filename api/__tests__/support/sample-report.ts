import type { Appointment, Deadline, Report } from '@models';
import { TOWN } from '../mocks/place.mock.ts';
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
 * @param changes - what is not the usual: nobody has an appointment, and nothing is due.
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
    ...changes,
  };
}
