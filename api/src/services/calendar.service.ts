import { createHash } from 'node:crypto';
import { CONSTANTS } from '@constants';
import { deps } from '@deps';
import { addDays, agendaOf, calendarContentOf, dayAt, logger, startOfDay } from '@helpers';
import { calendarFeedIntegration } from '@integrations';
import type { AgendaDay, AgendaWindow, Calendar } from '@models';
import { calendarRepository } from '@repositories';

/** The calendars, read from their files: the api only reads them, so an appointment is written where it always was. */
export class CalendarService {
  /**
   * @returns the calendars that are connected, in the order of their addresses; one that has never answered has no name.
   */
  async list(): Promise<Calendar[]> {
    const keys = [...this.addresses().keys()];
    const saved = new Map((await calendarRepository.list(keys)).map(calendar => [calendar.key, calendar]));
    return keys.map(key => saved.get(key) ?? { key, name: null, readAt: null });
  }

  /**
   * Reads the appointments of some days, from the last time each calendar answered.
   *
   * @param window - the days, and the zone they are of.
   * @returns the days that have something, in order.
   */
  async agenda(window: AgendaWindow): Promise<AgendaDay[]> {
    const { from, to, timeZone } = window;
    const appointments = await calendarRepository.appointments([...this.addresses().keys()], {
      from,
      to,
      start: startOfDay(from, timeZone),
      end: startOfDay(to, timeZone),
    });
    return agendaOf(appointments, window);
  }

  /**
   * Asks every calendar for its file, and keeps what it says. One that does not answer, or answers with something else,
   * keeps the appointments it had, and does not stop the others.
   *
   * @param timeZone - the zone of the place, for the days to look in.
   * @param now - the moment of the request.
   * @returns whether they all answered.
   */
  async refresh(timeZone: string, now = new Date()): Promise<boolean> {
    const addresses = this.addresses();
    await calendarRepository.keepOnly([...addresses.keys()]);
    const today = dayAt(now, timeZone);
    const window = { from: addDays(today, -1), to: addDays(today, CONSTANTS.CALENDARS.DAYS_AHEAD), timeZone };
    const answers = await Promise.all(
      [...addresses].map(async ([key, address], index) => {
        // The log names a calendar by its line in the file: its address is a secret, and its name a person's own.
        const name = `Calendar ${index + 1}`;
        try {
          const content = calendarContentOf(await calendarFeedIntegration.read(address, name), window);
          await calendarRepository.save(key, content, now);
          return true;
        } catch (error: unknown) {
          logger.warn(`${name} was not refreshed`, { reason: (error as Error).message });
          return false;
        }
      }),
    );
    return answers.every(Boolean);
  }

  /**
   * @returns the addresses of the calendars, each under the key the database knows it by: a digest, so whoever reads the
   * database, or a copy of it, does not get to the calendar.
   */
  private addresses(): Map<string, string> {
    return new Map(
      deps().environment.calendarAddresses.map(address => [
        createHash('sha256').update(address).digest('hex').slice(0, 16),
        address,
      ]),
    );
  }
}

/** The instance the other services use. */
export const calendarService = new CalendarService();
