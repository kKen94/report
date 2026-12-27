import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONSTANTS } from '@constants';
import { logger } from '@helpers';
import { BackgroundService, calendarService, noticeService, placeService, weatherService } from '@services';
import { TOWN } from '../mocks/place.mock.ts';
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
    vi.spyOn(calendarService, 'refresh').mockResolvedValue(true);
    vi.spyOn(noticeService, 'sendDue').mockResolvedValue();
  });

  afterEach(async () => {
    await background.stop();
    vi.useRealTimers();
  });

  describe('When it starts', () => {
    it('Then everything is asked at once, for the place, and then again when it is old', async () => {
      expect.assertions(5);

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

    it('Then without a place there is no weather to ask for, and the calendars are read all the same', async () => {
      expect.assertions(2);
      vi.mocked(placeService.list).mockResolvedValue({ current: null, recent: [] });

      background.start();
      await vi.advanceTimersByTimeAsync(0);

      expect(weatherService.refresh).not.toHaveBeenCalled();
      expect(calendarService.refresh).toHaveBeenCalledExactlyOnceWith('Europe/Rome', at(9));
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
