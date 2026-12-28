import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONSTANTS } from '@constants';
import { logger } from '@helpers';
import type { Place } from '@models';
import {
  BackgroundService,
  calendarService,
  departureService,
  houseService,
  kitchenService,
  newsService,
  noticeService,
  placeService,
  tripService,
  weatherService,
} from '@services';
import { CITY, ISLAND, TOWN } from '../mocks/place.mock.ts';
import { NEW_TRIP } from '../mocks/trip.mock.ts';
import { at } from '../support/sample-weather.ts';

/**
 * @param minutes - how long to wait, on the clock of the specs.
 */
async function minutesPass(minutes: number): Promise<void> {
  await vi.advanceTimersByTimeAsync(minutes * 60 * CONSTANTS.SECOND_MS);
}

// The other services are replaced here: what matters is when each is asked, and that nothing stops the next look.
describe('Given the work in the background', () => {
  let background: BackgroundService;

  beforeEach(() => {
    vi.useFakeTimers({ now: at(9) });
    background = new BackgroundService();
    vi.spyOn(placeService, 'list').mockResolvedValue({ current: TOWN, recent: [] });
    vi.spyOn(weatherService, 'refresh').mockResolvedValue(true);
    vi.spyOn(weatherService, 'refreshAhead').mockResolvedValue(true);
    vi.spyOn(calendarService, 'refresh').mockResolvedValue(true);
    vi.spyOn(noticeService, 'sendDue').mockResolvedValue();
    vi.spyOn(tripService, 'list').mockResolvedValue([]);
    vi.spyOn(houseService, 'refresh').mockResolvedValue();
    vi.spyOn(kitchenService, 'refresh').mockResolvedValue();
    vi.spyOn(departureService, 'refresh').mockResolvedValue();
    vi.spyOn(newsService, 'refresh').mockResolvedValue(true);
  });

  afterEach(async () => {
    await background.stop();
    vi.useRealTimers();
  });

  describe('When it starts', () => {
    it('Then everything is asked at once, for the place, and then again when it is old', async () => {
      expect.assertions(8);

      background.start();
      await vi.advanceTimersByTimeAsync(0);

      expect(weatherService.refresh).toHaveBeenCalledExactlyOnceWith(TOWN, at(9));
      expect(calendarService.refresh).toHaveBeenCalledExactlyOnceWith('Europe/Rome', at(9));

      await minutesPass(9);

      expect(weatherService.refresh).toHaveBeenCalledTimes(1);

      await minutesPass(1);

      expect([weatherService.refresh, calendarService.refresh].map(spy => vi.mocked(spy).mock.calls.length)).toEqual([
        2, 2,
      ]);
      expect(noticeService.sendDue).toHaveBeenCalledTimes(11);
      // What the services at home say is of the minute.
      expect(vi.mocked(houseService.refresh).mock.calls.slice(0, 2)).toEqual([[at(9)], [at(9 + 1 / 60)]]);
      // So is what menu says, of the day it is there.
      expect(vi.mocked(kitchenService.refresh).mock.calls.slice(0, 2)).toEqual([
        ['Europe/Rome', at(9)],
        ['Europe/Rome', at(9 + 1 / 60)],
      ]);
      // Who asks when to leave decides by itself how often.
      expect(vi.mocked(departureService.refresh).mock.calls.slice(0, 2)).toEqual([
        [TOWN, at(9)],
        [TOWN, at(9 + 1 / 60)],
      ]);
    });

    it.each([
      [false, true, 2, 1],
      [true, false, 1, 2],
    ])(
      'Then what did not come is asked again sooner, by itself: weather %s, calendars %s',
      async (weather, calendars, weatherTimes, calendarTimes) => {
        expect.assertions(2);
        vi.mocked(weatherService.refresh).mockResolvedValue(weather);
        vi.mocked(calendarService.refresh).mockResolvedValue(calendars);

        background.start();
        await minutesPass(3);

        expect(weatherService.refresh).toHaveBeenCalledTimes(weatherTimes);
        expect(calendarService.refresh).toHaveBeenCalledTimes(calendarTimes);
      },
    );

    it('Then the days are the ones of the place, wherever it is', async () => {
      expect.assertions(2);
      vi.mocked(placeService.list).mockResolvedValue({ current: { ...TOWN, timeZone: 'Asia/Tokyo' }, recent: [] });

      background.start();
      await vi.advanceTimersByTimeAsync(0);

      expect(calendarService.refresh).toHaveBeenCalledExactlyOnceWith('Asia/Tokyo', at(9));
      expect(kitchenService.refresh).toHaveBeenCalledExactlyOnceWith('Asia/Tokyo', at(9));
    });

    it('Then without a place there is no weather to ask for, and the calendars are read all the same', async () => {
      expect.assertions(2);
      vi.mocked(placeService.list).mockResolvedValue({ current: null, recent: [] });

      background.start();
      await vi.advanceTimersByTimeAsync(0);

      expect(weatherService.refresh).not.toHaveBeenCalled();
      expect(calendarService.refresh).toHaveBeenCalledExactlyOnceWith('Europe/Rome', at(9));
    });
  });

  describe('When it is time for the news', () => {
    it('Then it looks every minute whether they are to be gathered, for the zone of the place', async () => {
      expect.assertions(2);

      background.start();
      await minutesPass(2);

      expect(newsService.refresh).toHaveBeenCalledTimes(3);
      expect(newsService.refresh).toHaveBeenLastCalledWith('Europe/Rome', at(9 + 2 / 60));
    });

    it('Then when no site answers they are left alone for a while', async () => {
      expect.assertions(2);
      vi.mocked(newsService.refresh).mockResolvedValue(false);

      background.start();
      await minutesPass(14);

      expect(newsService.refresh).toHaveBeenCalledTimes(1);

      await minutesPass(1);

      expect(newsService.refresh).toHaveBeenCalledTimes(2);
    });
  });

  describe('When there is a trip', () => {
    /** Makes the places of the trips the ones given, the next one first. */
    const goingTo = (...places: Place[]): void => {
      vi.mocked(tripService.list).mockResolvedValue(places.map((place, id) => ({ id, ...NEW_TRIP, place })));
    };

    /** How many times the weather of a place was asked for. */
    const timesAsked = (place: Place): number =>
      vi.mocked(weatherService.refreshAhead).mock.calls.filter(([asked]) => asked.id === place.id).length;

    it('Then the weather of the next one is asked for once an hour, and of the others never', async () => {
      expect.assertions(4);
      goingTo(ISLAND, CITY);

      background.start();
      await minutesPass(59);

      expect(timesAsked(ISLAND)).toBe(1);

      await minutesPass(1);

      expect(timesAsked(ISLAND)).toBe(2);
      expect(timesAsked(CITY)).toBe(0);
      expect(weatherService.refreshAhead).toHaveBeenLastCalledWith(ISLAND, at(10));
    });

    it('Then one that did not come is asked again sooner', async () => {
      expect.assertions(1);
      goingTo(ISLAND);
      vi.mocked(weatherService.refreshAhead).mockResolvedValue(false);

      background.start();
      await minutesPass(3);

      expect(timesAsked(ISLAND)).toBe(2);
    });

    it('Then another place is asked for at once', async () => {
      expect.assertions(1);
      goingTo(ISLAND);
      background.start();
      await minutesPass(5);

      goingTo(CITY);
      await minutesPass(1);

      expect(timesAsked(CITY)).toBe(1);
    });

    it('Then once they are there, its weather is the one of the report, asked for once', async () => {
      expect.assertions(2);
      goingTo(TOWN);

      background.start();
      await vi.advanceTimersByTimeAsync(0);

      expect(timesAsked(TOWN)).toBe(0);
      expect(weatherService.refresh).toHaveBeenCalledExactlyOnceWith(TOWN, at(9));
    });
  });

  describe('When a look takes longer than a minute', () => {
    it('Then the next one waits for it, and so does the stop', async () => {
      expect.assertions(4);
      let finish = (): void => undefined;
      vi.mocked(noticeService.sendDue).mockImplementationOnce(
        async () => new Promise<void>(resolve => (finish = resolve)),
      );
      background.start();
      await minutesPass(3);

      expect(noticeService.sendDue).toHaveBeenCalledTimes(1);

      let stopped = false;
      const stop = background.stop().then(() => (stopped = true));
      await minutesPass(1);

      expect(stopped).toBe(false);

      finish();
      await stop;
      await minutesPass(5);

      expect(stopped).toBe(true);
      expect(noticeService.sendDue).toHaveBeenCalledTimes(1);
    });
  });

  describe('When a look fails', () => {
    it('Then the log says why, and the next one goes on', async () => {
      expect.assertions(3);
      vi.mocked(placeService.list).mockRejectedValueOnce(
        new Error('Query failed', { cause: new Error('connect ECONNREFUSED') }),
      );
      const error = vi.spyOn(logger, 'error');

      background.start();
      await vi.advanceTimersByTimeAsync(0);

      expect(error).toHaveBeenCalledExactlyOnceWith('The work in the background failed', {
        stack: expect.stringMatching(/^Error: Query failed\n/) as string,
        cause: expect.stringMatching(/^Error: connect ECONNREFUSED\n/) as string,
      });
      expect(noticeService.sendDue).not.toHaveBeenCalled();

      await minutesPass(1);

      expect(noticeService.sendDue).toHaveBeenCalledTimes(1);
    });
  });
});
