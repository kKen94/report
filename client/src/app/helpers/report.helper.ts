import { CONSTANTS } from '@constants';
import type {
  Appointment,
  AppointmentAnswer,
  House,
  HouseAnswer,
  News,
  NewsAnswer,
  Place,
  Report,
  ReportAnswer,
  Story,
  StoryAnswer,
  Trip,
  TripAnswer,
  Weather,
  WeatherAnswer,
  WeatherDay,
  WeatherDayAnswer,
} from '@models';
import { twilightOn } from './sun.helper';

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
    // A weather is always of a place.
    weather: answer.weather && answer.place && weatherOf(answer.weather, answer.place),
    calendars: answer.calendars.map(({ name, readAt }) => ({
      name,
      readAt: readAt === undefined ? undefined : instantOf(readAt),
    })),
    days: answer.days.map(({ day, appointments }) => ({
      day,
      appointments: appointments.map(each => appointmentOf(each)),
    })),
    deadlines: [...answer.deadlines],
    parcels: [...(answer.parcels ?? [])],
    trips: (answer.trips ?? []).map(trip => tripOf(trip)),
    house: answer.house && houseOf(answer.house),
    news: answer.news && newsOf(answer.news),
    savedStories: [...(answer.savedStories ?? [])],
    hasAssistant: answer.assistant ?? false,
  };
}

/**
 * Turns the api's stories into the ones the pages read.
 *
 * @param answer - some stories, as the api or the browser's storage gives them.
 * @returns the stories.
 * @throws Error when the moment one came out is not a moment.
 */
export function storiesOf(answer: readonly StoryAnswer[]): Story[] {
  return answer.map(({ publishedAt, ...story }) => ({
    ...story,
    publishedAt: publishedAt === undefined ? undefined : instantOf(publishedAt),
  }));
}

/**
 * @param report - the report.
 * @returns the time zone of its hours: the place's, or the first one until there is a place.
 */
export function zoneOf(report: Report): string {
  return report.place?.timeZone ?? CONSTANTS.FIRST_TIME_ZONE;
}

/**
 * @param answer - a trip, as the api gives it.
 * @returns the trip.
 */
function tripOf({ id, name, place, firstDay, lastDay, note, stays, weather }: TripAnswer): Trip {
  return { id, name, place, firstDay, lastDay, note, stays: [...stays], weather: weather && weatherOf(weather, place) };
}

/**
 * @param answer - the services at home, as the api gives them.
 * @returns the services.
 */
function houseOf({ address, readAt, groups }: HouseAnswer): House {
  return {
    address,
    readAt: readAt === undefined ? undefined : instantOf(readAt),
    groups: groups.map(({ name, services }) => ({
      name,
      services: services.map(service => ({
        name: service.name,
        state: service.state,
        since: service.since === undefined ? undefined : instantOf(service.since),
      })),
    })),
  };
}

/**
 * @param answer - the news, as the api gives them.
 * @returns the news.
 */
function newsOf({ day, gatheredAt, stories, earlier = [] }: NewsAnswer): News {
  return {
    day,
    gatheredAt: gatheredAt === undefined ? undefined : instantOf(gatheredAt),
    stories: storiesOf(stories),
    earlier: [...earlier],
  };
}

/**
 * @param answer - the weather, as the api gives it.
 * @param place - where it is.
 * @returns the weather.
 */
function weatherOf(answer: WeatherAnswer, place: Place): Weather {
  return {
    readAt: instantOf(answer.readAt),
    stations: answer.stations,
    hours: answer.hours.map(hour => ({
      from: instantOf(hour.from),
      condition: hour.condition,
      temperature: hour.temperature,
      feels: hour.feels,
      chance: hour.chance,
      rain: hour.rain,
      snow: hour.snow,
      wind: hour.wind,
      windFrom: hour.windFrom,
      gusts: hour.gusts,
      humidity: hour.humidity,
      uv: hour.uv,
    })),
    days: answer.days.map(day => weatherDayOf(day, place)),
    winds: (answer.winds ?? []).map(({ from, to }) => ({ from: instantOf(from), to: instantOf(to) })),
    headlines: answer.headlines.map(({ from, lead, rest }) => ({ from: instantOf(from), lead, rest })),
  };
}

/**
 * @param answer - a day of weather, as the api gives it.
 * @param place - where it is.
 * @returns the day.
 */
function weatherDayOf(
  { day, from, condition, low, high, daylight, sunrise, sunset }: WeatherDayAnswer,
  place: Place,
): WeatherDay {
  const sun =
    daylight === 'sun'
      ? { rise: instantOf(sunrise), set: instantOf(sunset), twilight: twilightOn(day, place) }
      : daylight;
  return { day, from: instantOf(from), condition, low, high, sun };
}

/**
 * @param answer - an appointment, as the api gives it.
 * @returns the appointment.
 */
function appointmentOf({ id, title, where, allDay, start, end, departure }: AppointmentAnswer): Appointment {
  return {
    id,
    title,
    where,
    time: allDay ? undefined : { start: instantOf(start), end: instantOf(end) },
    departure: departure && { at: instantOf(departure.at), minutes: departure.minutes },
  };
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
