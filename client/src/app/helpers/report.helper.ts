import { CONSTANTS } from '@constants';
import type {
  Appointment,
  AppointmentAnswer,
  Report,
  ReportAnswer,
  Weather,
  WeatherAnswer,
  WeatherDay,
  WeatherDayAnswer,
} from '@models';

/**
 * Turns the api's report into the one the pages read, with its moments as numbers.
 *
 * @param answer - the report, as the api or the browser's storage gives it.
 * @returns the report.
 * @throws Error when one of its moments is not a moment: a page never shows an hour nobody wrote.
 */
export function reportOf(answer: ReportAnswer): Report {
  return {
    writtenAt: instantOf(answer.writtenAt),
    place: answer.place,
    recentPlaces: [...answer.recentPlaces],
    weather: answer.weather && weatherOf(answer.weather),
    calendars: answer.calendars.map(({ name, readAt }) => ({
      name,
      readAt: readAt === undefined ? undefined : instantOf(readAt),
    })),
    days: answer.days.map(({ day, appointments }) => ({
      day,
      appointments: appointments.map(each => appointmentOf(each)),
    })),
    deadlines: [...answer.deadlines],
  };
}

/**
 * @param report - the report.
 * @returns the time zone of its hours: the place's, or the first one until there is a place.
 */
export function zoneOf(report: Report): string {
  return report.place?.timeZone ?? CONSTANTS.FIRST_TIME_ZONE;
}

/**
 * @param answer - the weather, as the api gives it.
 * @returns the weather.
 */
function weatherOf(answer: WeatherAnswer): Weather {
  return {
    readAt: instantOf(answer.readAt),
    hours: answer.hours.map(({ from, condition, temperature, chance }) => ({
      from: instantOf(from),
      condition,
      temperature,
      chance,
    })),
    days: answer.days.map(day => weatherDayOf(day)),
    headlines: answer.headlines.map(({ from, lead, rest }) => ({ from: instantOf(from), lead, rest })),
  };
}

/**
 * @param answer - a day of weather, as the api gives it.
 * @returns the day.
 */
function weatherDayOf({ day, from, condition, low, high, daylight, sunrise, sunset }: WeatherDayAnswer): WeatherDay {
  const sun = daylight === 'sun' ? { rise: instantOf(sunrise), set: instantOf(sunset) } : daylight;
  return { day, from: instantOf(from), condition, low, high, sun };
}

/**
 * @param answer - an appointment, as the api gives it.
 * @returns the appointment.
 */
function appointmentOf({ id, title, where, allDay, start, end }: AppointmentAnswer): Appointment {
  return { id, title, where, time: allDay ? undefined : { start: instantOf(start), end: instantOf(end) } };
}

/**
 * @param text - a moment, in ISO 8601.
 * @returns the moment, in milliseconds since 1970.
 * @throws Error when it is not one.
 */
function instantOf(text: string | undefined): number {
  const instant = Date.parse(text ?? '');
  if (Number.isNaN(instant)) throw new Error(`Not a moment in ISO 8601: '${text ?? ''}'.`);
  return instant;
}
