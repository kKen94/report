import type { Condition, Report, ReportAnswer, WeatherAnswer } from '@models';
import { reportOf } from '../../app/helpers/report.helper';

/** The midnight a day begins at in Rome: Monday 28 December 2026. */
const MIDNIGHT = Date.parse('2026-12-27T23:00:00Z');
const DAYS = [
  '2026-12-28',
  '2026-12-29',
  '2026-12-30',
  '2026-12-31',
  '2027-01-01',
  '2027-01-02',
  '2027-01-03',
] as const;

/**
 * @param hour - an hour of that Monday, on the clocks of Rome: 14.5 is half past two, 33 is nine of the day after.
 * @returns the moment, in milliseconds since 1970.
 */
export function atHourOf(hour: number): number {
  return MIDNIGHT + Math.round(hour * 60) * 60_000;
}

/**
 * @param hour - an hour of that Monday.
 * @returns the moment, as the api writes it.
 */
export function isoAt(hour: number): string {
  return new Date(atHourOf(hour)).toISOString();
}

/**
 * Makes the weather from that Monday on: the sun rises at 7:50 and sets at 16:40, and every hour has 6 degrees.
 *
 * @param spells - what it does, and for how many hours, from midnight; the last one goes on.
 * @returns the weather, as the api writes it.
 */
export function sampleWeather(...spells: [Condition, number][]): WeatherAnswer {
  const listed = spells.flatMap(([condition, hours]) => Array.from({ length: hours }, () => condition));
  const conditions = Array.from({ length: 72 }, (_, hour) => listed[hour] ?? listed.at(-1) ?? 'cloud');
  return {
    readAt: isoAt(9.75),
    hours: conditions.map((condition, hour) => ({ from: isoAt(hour), condition, temperature: 6, chance: 0 })),
    days: DAYS.map((day, index) => ({
      day,
      from: isoAt(24 * index),
      condition: conditions[24 * index + 12] ?? 'cloud',
      low: index - 2,
      high: index + 7,
      daylight: 'sun' as const,
      sunrise: isoAt(24 * index + 7 + 50 / 60),
      sunset: isoAt(24 * index + 16 + 40 / 60),
    })),
    headlines: [
      { from: isoAt(0), lead: 'Grigio ma asciutto.', rest: 'Niente ombrello.' },
      { from: isoAt(17), lead: 'Notte nuvolosa.', rest: 'Domani sole.' },
    ],
  };
}

/**
 * Makes the report of that Monday, as the api writes it: a town, clouds, a calendar and nothing else.
 *
 * @param change - what is different.
 * @returns the report.
 */
export function sampleAnswer(change: Partial<ReportAnswer> = {}): ReportAnswer {
  return {
    writtenAt: isoAt(10),
    place: {
      id: 1,
      name: 'Borgo',
      area: 'Toscana, Italia',
      latitude: 43.8,
      longitude: 11.25,
      timeZone: 'Europe/Rome',
    },
    recentPlaces: [],
    weather: sampleWeather(),
    calendars: [{ name: 'Casa', readAt: isoAt(9.9) }],
    days: [],
    deadlines: [],
    ...change,
  };
}

/**
 * Makes the same report, as the pages read it.
 *
 * @param change - what is different.
 * @returns the report.
 */
export function sampleReport(change: Partial<ReportAnswer> = {}): Report {
  return reportOf(sampleAnswer(change));
}

/**
 * Makes an appointment of the api's.
 *
 * @param title - its title, which is its id too.
 * @param hours - when it starts and ends, in hours of that Monday; none for one of the whole day.
 * @param where - where it is.
 * @returns the appointment.
 */
export function appointment(
  title: string,
  hours?: readonly [number, number],
  where?: string,
): ReportAnswer['days'][number]['appointments'][number] {
  const place = where === undefined ? {} : { where };
  if (!hours) return { id: title, title, ...place, allDay: true };
  return { id: title, title, ...place, allDay: false, start: isoAt(hours[0]), end: isoAt(hours[1]) };
}
