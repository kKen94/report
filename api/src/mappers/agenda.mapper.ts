import { AgendaDayDto, AppointmentDto, CalendarDto } from 'dto';
import type { AgendaDay, Calendar } from '@models';
import { toDepartureDto } from './departure.mapper.ts';

/**
 * @param day - a day from CalendarService.
 * @returns the dto the client reads.
 */
export function toAgendaDayDto({ day, appointments }: AgendaDay): AgendaDayDto {
  return Object.assign(new AgendaDayDto(), {
    day,
    appointments: appointments.map(appointment => {
      const { id, title, where, allDay } = appointment;
      return Object.assign(new AppointmentDto(), {
        id,
        title,
        where: where ?? undefined,
        allDay,
        // A whole day has no hours: the day it is in says it all.
        start: allDay ? undefined : appointment.start.toISOString(),
        end: allDay ? undefined : appointment.end.toISOString(),
        departure: allDay || !appointment.departure ? undefined : toDepartureDto(appointment.departure),
      } satisfies AppointmentDto);
    }),
  } satisfies AgendaDayDto);
}

/**
 * @param calendar - a calendar from CalendarService.
 * @returns the dto the client reads, without what the calendar has not said yet; its key stays here.
 */
export function toCalendarDto({ name, readAt }: Calendar): CalendarDto {
  return Object.assign(new CalendarDto(), {
    name: name ?? undefined,
    readAt: readAt?.toISOString(),
  } satisfies CalendarDto);
}
