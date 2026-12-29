import { CONSTANTS } from '@constants';
import { deps } from '@deps';
import { addDays, dayAt } from '@helpers';
import type { Report, ReportTrip } from '@models';
import { calendarService } from './calendar.service.ts';
import { deadlineService } from './deadline.service.ts';
import { departureService } from './departure.service.ts';
import { houseService } from './house.service.ts';
import { newsService } from './news.service.ts';
import { parcelService } from './parcel.service.ts';
import { placeService } from './place.service.ts';
import { savedStoryService } from './saved-story.service.ts';
import { tripService } from './trip.service.ts';
import { weatherService } from './weather.service.ts';

/**
 * The report of the day: what every page of the app, the morning notice and any screen to come are drawn from. It only
 * reads what is already kept, so it answers at once, whatever the services outside do.
 */
export class ReportService {
  /**
   * @param now - the moment it is written.
   * @returns the report, with the days of the place it is for.
   */
  async write(now = new Date()): Promise<Report> {
    const { current: place, recent: recentPlaces } = await placeService.list();
    const timeZone = place?.timeZone ?? CONSTANTS.FIRST_TIME_ZONE;
    const today = dayAt(now, timeZone);
    const [weather, calendars, agenda, deadlines, parcels, trips, news, saved] = await Promise.all([
      place === null ? null : weatherService.read(place, now),
      calendarService.list(),
      calendarService.agenda({ from: today, to: addDays(today, CONSTANTS.AGENDA_DAYS), timeZone }),
      deadlineService.list(now),
      parcelService.list(now),
      this.trips(now),
      newsService.read(timeZone, now),
      savedStoryService.list(),
    ]);
    return {
      writtenAt: now,
      place,
      recentPlaces,
      weather,
      calendars,
      days: departureService.on(agenda, place),
      deadlines,
      parcels,
      trips,
      house: houseService.read(),
      news,
      savedStories: saved.map(({ id }) => id),
      assistant: deps().environment.mcpToken !== undefined,
    };
  }

  /**
   * @param now - the moment the report is written.
   * @returns the trips, the next one with the weather there: of the others it is too early to say.
   */
  private async trips(now: Date): Promise<ReportTrip[]> {
    const [next, ...others] = await tripService.list(now);
    if (next === undefined) return [];
    const weather = await weatherService.read(next.place, now);
    return [{ ...next, weather }, ...others.map(trip => ({ ...trip, weather: null }))];
  }
}

/** The instance the controllers and the other services use. */
export const reportService = new ReportService();
