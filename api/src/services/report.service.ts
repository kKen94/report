import { CONSTANTS } from '@constants';
import { addDays, dayAt } from '@helpers';
import type { Report } from '@models';
import { calendarService } from './calendar.service.ts';
import { deadlineService } from './deadline.service.ts';
import { placeService } from './place.service.ts';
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
    const [weather, calendars, days, deadlines] = await Promise.all([
      place === null ? null : weatherService.read(place, now),
      calendarService.list(),
      calendarService.agenda({ from: today, to: addDays(today, CONSTANTS.AGENDA_DAYS), timeZone }),
      deadlineService.list(now),
    ]);
    return { writtenAt: now, place, recentPlaces, weather, calendars, days, deadlines };
  }
}

/** The instance the controllers and the other services use. */
export const reportService = new ReportService();
