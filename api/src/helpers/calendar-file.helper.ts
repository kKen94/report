import ICAL from 'ical.js';
import { CONSTANTS } from '@constants';
import type { AgendaWindow, Appointment, CalendarContent, OccurrenceDetails } from '@models';
import { logger } from './logger.helper.ts';
import { timeLimit } from './time-limit.helper.ts';
import { addDays, isTimeZone, momentOf, startOfDay } from './zoned-time.helper.ts';

/**
 * Reads a calendar's file (iCalendar, RFC 5545) and lists the appointments of some days, each repeated one as many times
 * as it happens in them.
 *
 * The hours are the ones on the clock of the zone each appointment names, turned into moments with the zones Node knows:
 * the ones the file describes are used only for a name Node has never heard, as those of Outlook.
 *
 * @param text - the file.
 * @param window - the days, and the zone for the hours that name none.
 * @param timeoutMs - how long one appointment may take, with its repeats.
 * @returns the calendar's name and its appointments; the cancelled ones and the refused ones are left out, and so are
 * the ones that cannot be read.
 * @throws Error when the text is not a calendar, when no appointment of it can be read, or when one never ends.
 */
export function calendarContentOf(
  text: string,
  window: AgendaWindow,
  timeoutMs: number = CONSTANTS.CALENDARS.APPOINTMENT_TIMEOUT_MS,
): CalendarContent {
  prepareLibrary();
  const root = componentOf(text);
  const name = textOf(root.getFirstPropertyValue('x-wr-calname'));
  const zone = textOf(root.getFirstPropertyValue('x-wr-timezone'));
  const days = { ...window, timeZone: zone !== null && isTimeZone(zone) ? zone : window.timeZone };
  const components = root.getAllSubcomponents('vevent').filter(component => component.hasProperty('dtstart'));
  const isException = (component: ICAL.Component): boolean => component.hasProperty('recurrence-id');
  const exceptions = Map.groupBy(components.filter(isException), component =>
    textOf(component.getFirstPropertyValue('uid')),
  );

  // By id: a repeated appointment moved from a time out of the days into them comes only from its own exception, and
  // one moved within them comes from both.
  const appointments = new Map<string, Appointment>();
  const cancelled: string[] = [];
  const unread: Error[] = [];
  const inTime = timeLimit(timeoutMs);
  const readOne = (component: ICAL.Component, index: number): void => {
    const uid = textOf(component.getFirstPropertyValue('uid'));
    const event = new ICAL.Event(component, { exceptions: isException(component) ? [] : (exceptions.get(uid) ?? []) });
    // Not every calendar gives them an id: the place in the file tells one from the others.
    event.uid = uid ?? `without-id-${index}`;
    if (!isLeftOut(component, name)) {
      const found = event.isRecurring() ? repeatsOf(event, days) : [appointmentOf(event, days)];
      for (const appointment of found) if (appointment !== null) appointments.set(appointment.id, appointment);
    } else if (isException(component)) cancelled.push(idOf(event));
  };
  for (const [index, component] of components.entries()) {
    // One that never ends gives the whole reading up: left out as the others, it would hold the server at each one.
    inTime(() => {
      try {
        readOne(component, index);
      } catch (error: unknown) {
        unread.push(error as Error);
      }
    });
  }
  for (const id of cancelled) appointments.delete(id);
  const [first] = unread;
  if (first !== undefined) {
    // With none of them the calendar counts as not read, and the app keeps what it had.
    if (unread.length === components.length) throw first;
    logger.warn(`Appointments that cannot be read are left out: ${unread.length}`, { reason: first.message });
  }
  return { name, appointments: [...appointments.values()] };
}

/**
 * Sets the library as this app needs it. A day written without saying that it is one (`DTSTART:20270106`) is read as a
 * day, as other calendars do. And nothing is kept of the days it looks at, which it would hold in memory for good: a
 * rule that matches none looks at millions of them.
 */
function prepareLibrary(): void {
  ICAL.design.strict = false;
  Object.defineProperties(ICAL.Time, { _dowCache: { get: nothingKept }, _wnCache: { get: nothingKept } });
}

/**
 * @returns a store with nothing in it, whatever was put there before.
 */
function nothingKept(): object {
  return {};
}

/**
 * @param text - the file.
 * @returns its calendar.
 * @throws Error when there is none in it, such as the page of a login.
 */
function componentOf(text: string): ICAL.Component {
  try {
    const parsed = ICAL.parse(text) as unknown[];
    const root = new ICAL.Component(parsed);
    if (root.name === 'vcalendar') return root;
  } catch (error: unknown) {
    throw new Error('It did not answer with a calendar', { cause: error });
  }
  throw new Error('It did not answer with a calendar');
}

/**
 * Lists the times a repeated appointment happens in some days. The times are counted from the first one, however old.
 *
 * @param event - the appointment, with its exceptions.
 * @param window - the days.
 * @returns each time, as an appointment of its own.
 */
function repeatsOf(event: ICAL.Event, window: AgendaWindow): (Appointment | null)[] {
  const found: (Appointment | null)[] = [];
  const iterator = event.iterator();
  for (let count = 0; count < CONSTANTS.CALENDARS.MAX_REPEATS; count += 1) {
    // The library says it always gives a time: after the last one it gives nothing.
    const next = iterator.next() as ICAL.Time | undefined;
    if (!next || dayOf(next) > window.to) return found;
    const { item, startDate, endDate } = event.getOccurrenceDetails(next) as OccurrenceDetails;
    const zone = item === event ? zonesOf(event).start : undefined;
    const zones = zone === undefined ? zonesOf(item) : { start: zone, end: zone };
    found.push(inWindow(`${event.uid}/${next.toString()}`, item, { startDate, endDate, zones }, window));
  }
  logger.warn('An appointment repeats too many times: the ones after the last counted are left out');
  return found;
}

/**
 * @param event - an appointment that happens once, or one time of a repeated one that was changed.
 * @param window - the days.
 * @returns the appointment; `null` when it is out of the days.
 */
function appointmentOf(event: ICAL.Event, window: AgendaWindow): Appointment | null {
  const { startDate, endDate } = event;
  return inWindow(idOf(event), event, { startDate, endDate, zones: zonesOf(event) }, window);
}

/**
 * @param event - an appointment.
 * @returns its id: its own in the calendar and, for a time of a repeated one, the time it was first given.
 */
function idOf(event: ICAL.Event): string {
  return event.isRecurrenceException() ? `${event.uid}/${event.recurrenceId.toString()}` : event.uid;
}

/**
 * Shapes one time of an appointment, when it is in the days.
 *
 * @param id - its id.
 * @param event - the appointment that has its title and its place.
 * @param when - when it starts and ends on the clock, and the zones of the two clocks.
 * @param window - the days.
 * @returns the appointment; `null` when it is over before the days, or begins after them.
 */
function inWindow(
  id: string,
  event: ICAL.Event,
  when: { startDate: ICAL.Time; endDate: ICAL.Time; zones: { start: string | null; end: string | null } },
  window: AgendaWindow,
): Appointment | null {
  const { startDate, endDate, zones } = when;
  const title = textOf(event.summary) ?? CONSTANTS.CALENDARS.UNTITLED;
  const where = textOf(event.location);
  if (startDate.isDate) {
    const firstDay = dayOf(startDate);
    // The day a calendar says it ends is the first one free.
    const dayBefore = addDays(dayOf(endDate), -1);
    const lastDay = dayBefore < firstDay ? firstDay : dayBefore;
    if (firstDay >= window.to || lastDay < window.from) return null;
    return { id, title, where, allDay: true, firstDay, lastDay };
  }
  const start = instantOf(startDate, zones.start, window.timeZone);
  const said = instantOf(endDate, zones.end, window.timeZone);
  const end = said < start ? start : said;
  const [from, to] = [startOfDay(window.from, window.timeZone), startOfDay(window.to, window.timeZone)];
  if (start >= to || end < from || (end.getTime() === from.getTime() && start < end)) return null;
  return { id, title, where, allDay: false, start, end };
}

/**
 * @param event - an appointment.
 * @returns the names of the zones its hours are in, as the file says them; `null` where it says none. The end has the
 * zone of the start when it is told as a length.
 */
function zonesOf(event: ICAL.Event): { start: string | null; end: string | null } {
  const zoneOf = (name: string): string | null => textOf(event.component.getFirstProperty(name)?.getParameter('tzid'));
  const start = zoneOf('dtstart');
  return { start, end: event.component.hasProperty('dtend') ? zoneOf('dtend') : start };
}

/**
 * @param time - what the clock shows.
 * @param zone - the zone the file names for it, if any.
 * @param otherwise - the zone of an hour that names none.
 * @returns the moment.
 */
function instantOf(time: ICAL.Time, zone: string | null, otherwise: string): Date {
  const { year, month, day, hour, minute, second } = time;
  const clock = { year, month, day, hour, minute, second };
  if (time.zone === ICAL.Timezone.utcTimezone) return momentOf(clock, 'UTC');
  if (zone !== null && isTimeZone(zone)) return momentOf(clock, zone);
  return time.zone === ICAL.Timezone.localTimezone ? momentOf(clock, otherwise) : time.toJSDate();
}

/**
 * @param time - a time of the calendar.
 * @returns its day on that clock, as `YYYY-MM-DD`.
 */
function dayOf({ year, month, day }: ICAL.Time): string {
  return new Temporal.PlainDate(year, month, day).toString();
}

/**
 * @param component - an appointment.
 * @param calendar - the name of the calendar, which for a person's own is their address.
 * @returns whether it does not happen for that person: it was cancelled, or they said no.
 */
function isLeftOut(component: ICAL.Component, calendar: string | null): boolean {
  if (textOf(component.getFirstPropertyValue('status'))?.toUpperCase() === 'CANCELLED') return true;
  const own = `mailto:${calendar ?? ''}`.toLowerCase();
  return component
    .getAllProperties('attendee')
    .some(
      attendee =>
        textOf(attendee.getFirstValue())?.toLowerCase() === own &&
        textOf(attendee.getParameter('partstat'))?.toUpperCase() === 'DECLINED',
    );
}

/**
 * @param value - what the library read of a property, of any type.
 * @returns its text without the spaces around it; `null` when it is not a text, or an empty one.
 */
function textOf(value: unknown): string | null {
  const text = typeof value === 'string' ? value.trim() : '';
  return text === '' ? null : text;
}
