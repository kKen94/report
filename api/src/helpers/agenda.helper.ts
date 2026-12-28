import type { AgendaDay, AgendaWindow, Appointment } from '@models';
import { addDays, dayAt } from './zoned-time.helper.ts';

/**
 * Puts the appointments in their days: one that takes many is in each of them, and one that is in two calendars, because
 * two people share it, is there once.
 *
 * @param appointments - the appointments of every calendar.
 * @param window - the days, and the zone they are of.
 * @returns the days with something in them, in order; in each, the appointments of whole days and then the others as
 * they start.
 */
export function agendaOf(appointments: readonly Appointment[], { from, to, timeZone }: AgendaWindow): AgendaDay[] {
  const once = new Map(appointments.toSorted(byPlace).map(appointment => [sameness(appointment), appointment]));
  const days = new Map<string, Appointment[]>();
  for (const appointment of once.values()) {
    const { firstDay, lastDay } = daysOf(appointment, timeZone);
    for (let day = firstDay < from ? from : firstDay; day <= lastDay && day < to; day = addDays(day, 1)) {
      days.set(day, [...(days.get(day) ?? []), appointment]);
    }
  }
  return [...days.entries()]
    .sort(([one], [two]) => (one < two ? -1 : 1))
    .map(([day, list]) => ({ day, appointments: list.sort(byStart) }));
}

/**
 * @param appointment - an appointment.
 * @returns what two copies of it have in common: the title and the time.
 */
function sameness(appointment: Appointment): string {
  const when = appointment.allDay
    ? [appointment.firstDay, appointment.lastDay]
    : [appointment.start.getTime(), appointment.end.getTime()];
  return [appointment.title, ...when].join('\n');
}

/**
 * The order of the copies of an appointment, of which the last one stays: one that says where it is comes after one that
 * does not, and the order they are read in changes nothing.
 *
 * @param one - an appointment.
 * @param two - another.
 * @returns a negative number when the first goes first.
 */
function byPlace(one: Appointment, two: Appointment): number {
  return (one.where ?? '').localeCompare(two.where ?? '') || one.id.localeCompare(two.id);
}

/**
 * @param appointment - an appointment.
 * @param timeZone - the zone of the days.
 * @returns the first and the last day it takes there: one that ends at midnight does not take the next day.
 */
function daysOf(appointment: Appointment, timeZone: string): { firstDay: string; lastDay: string } {
  if (appointment.allDay) return appointment;
  const { start, end } = appointment;
  const lastMoment = new Date(Math.max(start.getTime(), end.getTime() - 1));
  return { firstDay: dayAt(start, timeZone), lastDay: dayAt(lastMoment, timeZone) };
}

/**
 * The order of a day: whole days first, then by the start; two alike by their title.
 *
 * @param one - an appointment.
 * @param two - another.
 * @returns a negative number when the first goes first.
 */
function byStart(one: Appointment, two: Appointment): number {
  const startOf = (appointment: Appointment): number => (appointment.allDay ? 0 : appointment.start.getTime());
  return startOf(one) - startOf(two) || one.title.localeCompare(two.title, 'it');
}
