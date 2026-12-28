import { CONSTANTS } from '@constants';
import type { Appointment, EventRow, Report, WeekDay } from '@models';
import { appointmentsOf } from './agenda.helper';
import { addDays, dayLabelOf, inDays, shortDayOf } from './days.helper';
import { atHour, hourOf, untilEnd, wallClockOf } from './wall-clock.helper';
import { capitalOf, lengthOf, shortOf } from './words.helper';

/**
 * Lists the days of the week strip, from today.
 *
 * @param report - the report.
 * @param today - the day it is, as `YYYY-MM-DD`.
 * @returns the days, each with a dot for every appointment, up to a few.
 */
export function weekOf(report: Report, today: string): WeekDay[] {
  const { DAYS, DOTS } = CONSTANTS.AGENDA;
  return Array.from({ length: DAYS }, (_, index) => {
    const day = addDays(today, index);
    const count = appointmentsOf(report, day).length;
    return {
      day,
      ...shortDayOf(day),
      label: `${dayLabelOf(day)}, ${countOf(count)}`,
      dots: Array.from({ length: Math.min(count, DOTS) }, (_dot, dot) => dot),
    };
  });
}

/**
 * Lists the appointments of a day.
 *
 * @param report - the report.
 * @param day - the day, as `YYYY-MM-DD`.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place.
 * @returns the appointments, the ones of the whole day first.
 */
export function eventRowsOf(report: Report, day: string, now: number, timeZone: string): EventRow[] {
  return appointmentsOf(report, day).map(appointment => eventRowOf(appointment, day, now, timeZone));
}

/**
 * @param day - a day, as `YYYY-MM-DD`.
 * @param today - the day it is.
 * @returns its name over its appointments: `Oggi`, `Domani`, `Giovedì 31 dicembre`.
 */
export function dayTitleOf(day: string, today: string): string {
  if (day === today) return 'Oggi';
  return capitalOf(day === addDays(today, 1) ? inDays(1) : dayLabelOf(day));
}

/**
 * @param appointment - an appointment.
 * @param day - the day shown, which may be one of many it takes.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place.
 * @returns its row.
 */
function eventRowOf(appointment: Appointment, day: string, now: number, timeZone: string): EventRow {
  const { id, title, where, time } = appointment;
  const place = where === undefined ? [] : [shortOf(where, CONSTANTS.AGENDA.WHERE_LETTERS)];
  if (!time) {
    const detail = ['Tutto il giorno', ...place].join(', ');
    return { id, title, time: undefined, detail, departure: undefined, isOver: false };
  }
  const isOver = time.end <= now;
  // One that takes many days has its hours under the first alone.
  const beginsThen = wallClockOf(time.start, timeZone).day === day;
  // One that has no length is a moment: an alarm, a train that leaves.
  const { day: today } = wallClockOf(now, timeZone);
  const until = time.end > time.start ? [capitalOf(untilEnd(time.end, day, today, timeZone))] : [];
  return {
    id,
    title,
    time: beginsThen ? hourOf(time.start, timeZone) : undefined,
    detail: [...(isOver ? ['Finito'] : until), ...place].join(', '),
    departure: beginsThen && time.start > now ? departureOf(appointment, day, now, timeZone) : undefined,
    isOver,
  };
}

/**
 * @param appointment - an appointment that has not begun.
 * @param day - the day it is written under, which is the one it begins, as `YYYY-MM-DD`.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place.
 * @returns when to leave for it: `Parti alle 8:25 (25 minuti in auto)`; nothing when nobody knows.
 */
function departureOf({ departure }: Appointment, day: string, now: number, timeZone: string): string | undefined {
  if (!departure) return undefined;
  const { at, minutes } = departure;
  const before = wallClockOf(at, timeZone).day === day ? '' : 'la sera prima ';
  const when = at <= now ? 'È ora di partire' : `Parti ${before}${atHour(at, timeZone)}`;
  return `${when} (${lengthOf(minutes)} in auto)`;
}

/**
 * @param count - how many appointments a day has.
 * @returns it in words.
 */
function countOf(count: number): string {
  if (count === 0) return 'nessun impegno';
  return count === 1 ? 'un impegno' : `${count} impegni`;
}
