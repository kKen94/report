import { CONSTANTS } from '@constants';
import { causesOf, logger } from '@helpers';
import { calendarService } from './calendar.service.ts';
import { departureService } from './departure.service.ts';
import { houseService } from './house.service.ts';
import { kitchenService } from './kitchen.service.ts';
import { newsService } from './news.service.ts';
import { noticeService } from './notice.service.ts';
import { placeService } from './place.service.ts';
import { tripService } from './trip.service.ts';
import { weatherService } from './weather.service.ts';

/**
 * What the api does by itself: it keeps the weather, the calendars, the hours to leave at, the services at home and what
 * there is to eat fresh, gathers the news of the day, and sends the morning notice. It looks once a minute whether there
 * is something to do, one look at a time, from when server.ts starts it to when it stops it.
 */
export class BackgroundService {
  private timer: NodeJS.Timeout | undefined;
  private looking: Promise<void> | undefined;
  /** When each is to be asked again, in milliseconds since 1970: at the start, at once. */
  private nextWeather = 0;
  private nextCalendars = 0;
  private nextNews = 0;
  /** The same for the place of the next trip: another place is asked for at once. */
  private nextAway = { placeId: 0, at: 0 };

  /** Looks now, and then once a minute. */
  start(): void {
    this.timer = setInterval(() => {
      // One look can last longer than a minute, when the services outside are slow: the next one waits its turn.
      this.looking ??= this.look().finally(() => {
        this.looking = undefined;
      });
    }, CONSTANTS.BACKGROUND.EVERY_MS);
    this.looking = this.look().finally(() => {
      this.looking = undefined;
    });
  }

  /**
   * Stops looking.
   *
   * @returns once the look that was going on is over: only then the database can be closed.
   */
  async stop(): Promise<void> {
    clearInterval(this.timer);
    await this.looking;
  }

  /**
   * Does what is to do at a moment. A failure is written in the log and goes no further: the next look tries again.
   *
   * @param now - the moment.
   */
  async look(now = new Date()): Promise<void> {
    try {
      const { current } = await placeService.list();
      const timeZone = current?.timeZone ?? CONSTANTS.FIRST_TIME_ZONE;
      const at = now.getTime();
      const { FRESH_MS, AWAY_MS, RETRY_MS } = CONSTANTS.BACKGROUND;
      await Promise.all([
        (async (): Promise<void> => {
          if (current === null || at < this.nextWeather) return;
          this.nextWeather = at + ((await weatherService.refresh(current, now)) ? FRESH_MS : RETRY_MS);
        })(),
        (async (): Promise<void> => {
          if (at < this.nextCalendars) return;
          this.nextCalendars = at + ((await calendarService.refresh(timeZone, now)) ? FRESH_MS : RETRY_MS);
        })(),
        (async (): Promise<void> => {
          const [trip] = await tripService.list(now);
          // Once they are there, the weather of the trip is the one of the report.
          if (trip === undefined || trip.place.id === current?.id) return;
          if (trip.place.id === this.nextAway.placeId && at < this.nextAway.at) return;
          const wait = (await weatherService.refreshAhead(trip.place, now)) ? AWAY_MS : RETRY_MS;
          this.nextAway = { placeId: trip.place.id, at: at + wait };
        })(),
        (async (): Promise<void> => {
          if (at < this.nextNews || (await newsService.refresh(timeZone, now))) return;
          this.nextNews = at + CONSTANTS.NEWS.RETRY_MS;
        })(),
        houseService.refresh(now),
        kitchenService.refresh(timeZone, now),
        departureService.refresh(current, now),
      ]);
      await noticeService.sendDue(now);
    } catch (error: unknown) {
      logger.error('The work in the background failed', { stack: (error as Error).stack, ...causesOf(error) });
    }
  }
}

/** The instance server.ts starts. */
export const backgroundService = new BackgroundService();
