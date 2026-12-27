import { CONSTANTS } from '@constants';
import type { Agenda, Appointment, Report, Sentence } from '@models';
import { addDays, dateIn, daysBetween, weekdayOf } from './days.helper';
import { atHour, untilEnd, wallClockOf } from './wall-clock.helper';
import { capitalOf, freeTimeOf, shortOf } from './words.helper';

/**
 * Says how the day goes on: how much time is free, and what comes next.
 *
 * @param report - the report.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place.
 * @returns the title of the agenda, the line on its tile, the place of the next appointment and the slice of the dial.
 */
export function agendaOf(report: Report, now: number, timeZone: string): Agenda {
  const { day: today } = wallClockOf(now, timeZone);
  const going = appointmentsOf(report, today).find(({ time }) => time && time.start <= now && now < time.end);
  const next = nextOf(report, now, today);
  const until = going?.time?.end ?? next?.time.start ?? Infinity;
  return {
    words: wordsOf(report, now, timeZone),
    line: lineOf(report, now, timeZone),
    fact: factOf(going ?? next?.appointment, now, timeZone),
    // Without a calendar nobody knows how much time is free.
    slice: report.calendars.length === 0 ? 0 : Math.min(100, ((until - now) / CONSTANTS.AGENDA.SLICE_MS) * 100),
  };
}

/**
 * @param report - the report.
 * @param day - a day, as `YYYY-MM-DD`.
 * @returns its appointments, the ones of the whole day first; none when it has none.
 */
export function appointmentsOf({ days }: Report, day: string): readonly Appointment[] {
  return days.find(each => each.day === day)?.appointments ?? [];
}

/**
 * Finds the next appointment with an hour.
 *
 * @param report - the report.
 * @param now - the moment it is.
 * @param today - the day it is, as `YYYY-MM-DD`.
 * @returns the appointment, with its day and its time; nothing when there is none in the days of the report.
 */
function nextOf(
  { days }: Report,
  now: number,
  today: string,
): { appointment: Appointment; day: string; time: { start: number; end: number } } | undefined {
  for (const { day, appointments } of days) {
    if (day < today) continue;
    for (const appointment of appointments) {
      const { time } = appointment;
      if (time && time.start > now) return { appointment, day, time };
    }
  }
  return undefined;
}

/**
 * @param report - the report.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place.
 * @returns the title of the agenda.
 */
function wordsOf(report: Report, now: number, timeZone: string): Sentence {
  const { EVENING_MINUTES, LONG_FREE_MINUTES } = CONSTANTS.AGENDA;
  if (report.calendars.length === 0) return { lead: 'Nessun calendario,', rest: 'per ora.' };
  const { day: today, minutes } = wallClockOf(now, timeZone);
  const list = appointmentsOf(report, today);
  const going = list.find(({ time }) => time && time.start <= now && now < time.end);
  if (going?.time) {
    return { lead: `${titleOf(going)},`, rest: `${untilEnd(going.time.end, today, today, timeZone)}.` };
  }
  const next = nextOf(report, now, today);
  if (next?.day === today) {
    const free = Math.ceil((next.time.start - now) / CONSTANTS.MINUTE_MS);
    // A title that was cut already ends with its dots.
    const rest = `poi ${titleOf(next.appointment)}.`.replace('….', '…');
    if (free > LONG_FREE_MINUTES) return { lead: `Niente fino ${atHour(next.time.start, timeZone)},`, rest };
    return { lead: `${freeTimeOf(free)},`, rest };
  }
  const rest = next ? laterOf(next.day, next.time.start, today, timeZone) : 'Niente in vista.';
  const wholeDay = list.find(({ time }) => !time);
  if (wholeDay) return { lead: `${titleOf(wholeDay)},`, rest: 'tutto il giorno.' };
  if (minutes >= EVENING_MINUTES) return { lead: 'Serata libera.', rest };
  return { lead: list.length > 0 ? 'Per oggi è tutto.' : 'Giornata libera.', rest };
}

/**
 * @param day - the day of the next appointment, which is not today.
 * @param start - when it starts.
 * @param today - the day it is.
 * @param timeZone - the time zone of the place.
 * @returns when things start again: `Domani si comincia alle 9.`
 */
function laterOf(day: string, start: number, today: string, timeZone: string): string {
  if (day === addDays(today, 1)) return `Domani si comincia ${atHour(start, timeZone)}.`;
  return `Il prossimo impegno è ${daysBetween(today, day) < 7 ? weekdayOf(day) : dateIn(day, 'il')}.`;
}

/**
 * @param report - the report.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place.
 * @returns the line on the agenda's tile: what is going on, or what comes next.
 */
function lineOf(report: Report, now: number, timeZone: string): string {
  if (report.calendars.length === 0) return 'Nessun calendario collegato';
  const { day: today } = wallClockOf(now, timeZone);
  const list = appointmentsOf(report, today);
  const going = list.find(({ time }) => time && time.start <= now && now < time.end);
  if (going?.time) return `${titleOf(going)}, ${untilEnd(going.time.end, today, today, timeZone)}`;
  const next = nextOf(report, now, today);
  if (!next) return 'Nessun impegno in vista';
  const title = titleOf(next.appointment);
  const days = daysBetween(today, next.day);
  if (days === 0) return `${title} ${atHour(next.time.start, timeZone)}`;
  if (days === 1) return `Domani: ${title} ${atHour(next.time.start, timeZone)}`;
  return `${capitalOf(days < 7 ? weekdayOf(next.day) : dateIn(next.day, 'il'))}: ${title}`;
}

/**
 * @param appointment - the appointment going on, or the next one.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place.
 * @returns when and where it is; nothing when its calendar does not say where.
 */
function factOf(appointment: Appointment | undefined, now: number, timeZone: string): Agenda['fact'] {
  if (!appointment?.time || appointment.where === undefined) return undefined;
  const { start } = appointment.time;
  const days = daysBetween(wallClockOf(now, timeZone).day, wallClockOf(start, timeZone).day);
  // Of one far away the title of the page has said the day; of one going on, when it ends.
  if (days > 1) return undefined;
  const when = atHour(start, timeZone);
  const title = start <= now ? 'Adesso' : capitalOf(days === 1 ? `domani ${when}` : when);
  return { title, text: shortOf(appointment.where, CONSTANTS.AGENDA.WHERE_LETTERS) };
}

/**
 * @param appointment - an appointment.
 * @returns its title, short enough for a sentence and without the full stop the sentence adds.
 */
function titleOf({ title }: Appointment): string {
  return shortOf(title.trim().replace(/\.+$/, ''), CONSTANTS.AGENDA.TITLE_LETTERS);
}
