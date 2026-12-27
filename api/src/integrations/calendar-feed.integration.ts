import { askOutside } from '@helpers';

/** The calendars' files, at the secret address each calendar has. */
export class CalendarFeedIntegration {
  /**
   * Reads a calendar's file.
   *
   * @param address - its address, which is a secret: whoever has it reads the calendar.
   * @param name - what an error calls the calendar, instead of its address.
   * @returns the file.
   * @throws ServiceUnavailableError when it does not answer.
   */
  async read(address: string, name: string): Promise<string> {
    return askOutside({ url: new URL(address), name, accept: 'text/calendar' });
  }
}

/** The instance the services use. */
export const calendarFeedIntegration = new CalendarFeedIntegration();
