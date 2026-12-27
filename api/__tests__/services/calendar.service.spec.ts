import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { deps, initDeps } from '@deps';
import { logger } from '@helpers';
import { calendarFeedIntegration } from '@integrations';
import { type Deps, ServiceUnavailableError } from '@models';
import { calendarRepository } from '@repositories';
import { CalendarService } from '@services';
import { HOME_CALENDAR, WORK_CALENDAR } from '../mocks/calendar.mock.ts';
import { calendarFile } from '../support/sample-calendar.ts';
import { appointment, wholeDay } from '../support/sample-report.ts';
import { at } from '../support/sample-weather.ts';

// The repository and the calendars' addresses are replaced here, at the service's edge.
describe('Given the calendar service', () => {
  let bound: Deps;

  beforeEach(() => {
    bound = deps();
    initDeps({ ...bound, environment: { ...bound.environment, calendarAddresses: [HOME_CALENDAR, WORK_CALENDAR] } });
  });

  afterEach(() => {
    initDeps(bound);
  });

  /**
   * @returns the keys the service knows its two calendars by.
   */
  async function keys(): Promise<string[]> {
    vi.spyOn(calendarRepository, 'list').mockResolvedValue([]);
    return (await new CalendarService().list()).map(({ key }) => key);
  }

  describe('When the calendars are listed', () => {
    it('Then each has a key that does not give its address away, and one that never answered has no name', async () => {
      expect.assertions(4);
      const [home = '', work = ''] = await keys();
      vi.spyOn(calendarRepository, 'list').mockResolvedValue([{ key: work, name: 'Lavoro', readAt: at(1) }]);

      expect(home).toMatch(/^[0-9a-f]{16}$/);
      expect(work).not.toBe(home);
      expect(HOME_CALENDAR).not.toContain(home);
      await expect(new CalendarService().list()).resolves.toEqual([
        { key: home, name: null, readAt: null },
        { key: work, name: 'Lavoro', readAt: at(1) },
      ]);
    });
  });

  describe('When the agenda is read', () => {
    it('Then it has the appointments of all of them, in their days', async () => {
      expect.assertions(2);
      const connected = await keys();
      const read = vi
        .spyOn(calendarRepository, 'appointments')
        .mockResolvedValue([appointment('Cena', 20), wholeDay('Ferie')]);

      const days = await new CalendarService().agenda({
        from: '2027-01-04',
        to: '2027-01-06',
        timeZone: 'Europe/Rome',
      });

      expect(days).toEqual([{ day: '2027-01-04', appointments: [wholeDay('Ferie'), appointment('Cena', 20)] }]);
      expect(read).toHaveBeenCalledExactlyOnceWith(connected, {
        from: '2027-01-04',
        to: '2027-01-06',
        start: at(0),
        end: at(48),
      });
    });
  });

  describe('When they are asked for what is new', () => {
    /** The first address of the calendars that are read, as they answer. */
    const answers = (text: Record<string, string>): void => {
      vi.spyOn(calendarFeedIntegration, 'read').mockImplementation(async (address, name) => {
        const file = text[address];
        if (file === undefined) throw new ServiceUnavailableError(`${name} answered with an error (status 404)`);
        return Promise.resolve(file);
      });
    };
    const file = (title: string, day: string): string =>
      calendarFile([[`UID:${title}`, `SUMMARY:${title}`, `DTSTART;VALUE=DATE:${day}`]], [`X-WR-CALNAME:${title}`]);

    it('Then what each says is kept, from yesterday to three months ahead', async () => {
      expect.assertions(3);
      const [home, work] = await keys();
      const keepOnly = vi.spyOn(calendarRepository, 'keepOnly').mockResolvedValue();
      const save = vi.spyOn(calendarRepository, 'save').mockResolvedValue();
      answers({ [HOME_CALENDAR]: file('Ieri', '20270103'), [WORK_CALENDAR]: file('Lontano', '20270406') });

      await expect(new CalendarService().refresh('Europe/Rome', at(9))).resolves.toBe(true);
      expect(keepOnly).toHaveBeenCalledExactlyOnceWith([home, work]);
      expect(save.mock.calls).toEqual([
        [
          home,
          {
            name: 'Ieri',
            appointments: [
              { id: 'Ieri', title: 'Ieri', where: null, allDay: true, firstDay: '2027-01-03', lastDay: '2027-01-03' },
            ],
          },
          at(9),
        ],
        [work, { name: 'Lontano', appointments: [] }, at(9)],
      ]);
    });

    it('Then one that does not answer keeps what it had, does not stop the others, and is named by its line', async () => {
      expect.assertions(4);
      const [, work] = await keys();
      vi.spyOn(calendarRepository, 'keepOnly').mockResolvedValue();
      const save = vi.spyOn(calendarRepository, 'save').mockResolvedValue();
      const warn = vi.spyOn(logger, 'warn');
      answers({ [WORK_CALENDAR]: file('Riunione', '20270104') });

      await expect(new CalendarService().refresh('Europe/Rome')).resolves.toBe(false);
      expect(save.mock.calls.map(([key]) => key)).toEqual([work]);
      expect(warn).toHaveBeenCalledExactlyOnceWith('Calendar 1 was not refreshed', {
        reason: 'Calendar 1 answered with an error (status 404)',
      });
      expect(JSON.stringify(warn.mock.calls)).not.toContain('secret');
    });

    it('Then a page that is not a calendar is as if it did not answer', async () => {
      expect.assertions(2);
      vi.spyOn(calendarRepository, 'keepOnly').mockResolvedValue();
      const save = vi.spyOn(calendarRepository, 'save').mockResolvedValue();
      answers({ [HOME_CALENDAR]: '<html>Accedi</html>', [WORK_CALENDAR]: '<html>Accedi</html>' });

      await expect(new CalendarService().refresh('Europe/Rome', at(9))).resolves.toBe(false);
      expect(save).not.toHaveBeenCalled();
    });
  });
});
