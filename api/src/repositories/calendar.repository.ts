import { and, gt, gte, inArray, lt, notInArray, or } from 'drizzle-orm';
import { CONSTANTS } from '@constants';
import { appointments, calendars } from '@db';
import { deps } from '@deps';
import type { Appointment, Calendar, CalendarContent } from '@models';

/** Reads and writes the calendars and their appointments, as each calendar last gave them. */
export class CalendarRepository {
  /**
   * @param keys - the calendars that are connected.
   * @returns those of them that have answered at least once.
   */
  async list(keys: readonly string[]): Promise<Calendar[]> {
    return deps()
      .database.select()
      .from(calendars)
      .where(inArray(calendars.key, [...keys]));
  }

  /**
   * Keeps what a calendar says in place of what it said before, all together: nobody reads half of it.
   *
   * @param key - the calendar.
   * @param content - its name and its appointments.
   * @param readAt - when it said it.
   */
  async save(key: string, { name, appointments: list }: CalendarContent, readAt: Date): Promise<void> {
    const rows = list.map(appointment => ({
      calendarKey: key,
      id: appointment.id,
      title: appointment.title,
      where: appointment.where,
      startAt: appointment.allDay ? null : appointment.start,
      endAt: appointment.allDay ? null : appointment.end,
      firstDay: appointment.allDay ? appointment.firstDay : null,
      lastDay: appointment.allDay ? appointment.lastDay : null,
    }));
    await deps().database.transaction(async tx => {
      await tx.delete(calendars).where(inArray(calendars.key, [key]));
      await tx.insert(calendars).values({ key, name, readAt });
      const { ROWS_PER_INSERT } = CONSTANTS.DATABASE;
      for (let first = 0; first < rows.length; first += ROWS_PER_INSERT) {
        await tx.insert(appointments).values(rows.slice(first, first + ROWS_PER_INSERT));
      }
    });
  }

  /**
   * Forgets the calendars that are not connected any more, with their appointments.
   *
   * @param keys - the ones that are.
   */
  async keepOnly(keys: readonly string[]): Promise<void> {
    await deps()
      .database.delete(calendars)
      .where(notInArray(calendars.key, [...keys]));
  }

  /**
   * Reads the appointments of some days.
   *
   * @param keys - the calendars that are connected.
   * @param days - the first day, as a day and as the moment it begins there, and the one after the last.
   * @returns the appointments that take some of those days, in no order; each has an id of its own among them all.
   */
  async appointments(
    keys: readonly string[],
    days: { from: string; to: string; start: Date; end: Date },
  ): Promise<Appointment[]> {
    const { startAt, endAt, firstDay, lastDay, calendarKey } = appointments;
    const rows = await deps()
      .database.select()
      .from(appointments)
      .where(
        and(
          inArray(calendarKey, [...keys]),
          or(
            and(lt(startAt, days.end), or(gt(endAt, days.start), gte(startAt, days.start))),
            and(lt(firstDay, days.to), gte(lastDay, days.from)),
          ),
        ),
      );
    return rows.flatMap((row): Appointment[] => {
      const { title, where } = row;
      const id = `${row.calendarKey}/${row.id}`;
      if (row.startAt !== null && row.endAt !== null) {
        return [{ id, title, where, allDay: false, start: row.startAt, end: row.endAt }];
      }
      if (row.firstDay === null || row.lastDay === null) return [];
      return [{ id, title, where, allDay: true, firstDay: row.firstDay, lastDay: row.lastDay }];
    });
  }
}

/** The instance the services use. */
export const calendarRepository = new CalendarRepository();
