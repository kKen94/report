import { CONSTANTS } from '@constants';
import type { Appointment, Departure, NoticePayload, Parcel, Report } from '@models';
import { addDays, dayAt, daysBetween, startOfDay, timeAt } from './zoned-time.helper.ts';

/**
 * Writes the morning notice: the sentence of the moment, then the first appointment and when to leave for it, what is to do by today, what
 * arrives, what a trip asks for and what has stopped at home.
 *
 * @param report - the report of the day.
 * @returns the notice.
 */
export function morningNotice(report: Report): NoticePayload {
  const { place, weather, writtenAt } = report;
  const timeZone = place?.timeZone ?? CONSTANTS.FIRST_TIME_ZONE;
  const today = dayAt(writtenAt, timeZone);
  const headline = weather?.headlines.findLast(({ from }) => from <= writtenAt);
  const title = headline ? `${headline.lead} ${headline.rest}` : 'Il rapporto di oggi è pronto.';
  const lines = [
    ...appointmentLines(report, today, timeZone),
    ...deadlineLines(report, today),
    ...parcelLines(report, today),
    ...tripLines(report, today, timeZone),
    ...houseLines(report),
  ];
  return noticeOf(title, lines.join('\n'));
}

/**
 * Writes what a browser gets as soon as it asks for the notice: if it shows up, so will the others.
 *
 * @param time - when it asked to have it.
 * @returns the notice.
 */
export function welcomeNotice(time: string): NoticePayload {
  return noticeOf('Avviso attivo', `Ogni mattina alle ${time.replace(/^0/, '')} arriva qui il rapporto del giorno.`);
}

/**
 * @param title - the first line.
 * @param body - the rest.
 * @returns the notice, which opens today's page.
 */
function noticeOf(title: string, body: string): NoticePayload {
  const { PAGE, ICON } = CONSTANTS.NOTICES;
  return {
    notification: {
      title,
      body,
      icon: ICON,
      tag: 'report',
      data: { onActionClick: { default: { operation: 'navigateLastFocusedOrOpen', url: PAGE } } },
    },
  };
}

/**
 * @param report - the report of the day.
 * @param today - the day it is there.
 * @param timeZone - the zone of the place.
 * @returns a line on the appointments of the day, unless nobody knows them because no calendar has ever answered.
 */
function appointmentLines({ days, calendars, writtenAt }: Report, today: string, timeZone: string): string[] {
  if (!calendars.some(({ readAt }) => readAt !== null)) return [];
  const now = timeAt(writtenAt, timeZone);
  const list = days.find(({ day }) => day === today)?.appointments ?? [];
  const isFromBefore = (one: Appointment): boolean => !one.allDay && dayAt(one.start, timeZone) < today;
  // One that goes on from a day before takes the day, as the whole ones do: it has no hour of today to say.
  const whole = list.filter(one => one.allDay || (isFromBefore(one) && one.end > writtenAt)).map(({ title }) => title);
  const timed = list.flatMap(one =>
    one.allDay || isFromBefore(one) ? [] : [{ ...one, at: timeAt(one.start, timeZone) }],
  );
  // By the minute, as people read it: the notice is written some seconds after its own.
  const left = timed.filter(({ at, end }) => at >= now || end > writtenAt);
  const next = left.find(({ at }) => at >= now) ?? left[0];
  if (next === undefined) return [whole.length > 0 ? `Oggi: ${whole.join(', ')}.` : 'Nessun impegno oggi.'];
  const others = left.length - 1;
  const more = others > 0 ? `, e ${others === 1 ? 'un altro impegno' : `altri ${others} impegni`}` : '';
  return [
    ...(whole.length > 0 ? [`Oggi: ${whole.join(', ')}.`] : []),
    `Alle ${next.at.replace(/^0/, '')} ${next.title}${more}.`,
    ...(next.departure && next.start > writtenAt ? [departureLine(next.departure, writtenAt, timeZone)] : []),
  ];
}

/**
 * @param departure - when to leave for the next appointment.
 * @param writtenAt - the moment of the notice.
 * @param timeZone - the zone of the place.
 * @returns the line: `Parti alle 8:25 (24 minuti in auto).`
 */
function departureLine({ at, minutes }: Departure, writtenAt: Date, timeZone: string): string {
  const when = at <= writtenAt ? 'È ora di partire' : `Parti al${theHour(timeAt(at, timeZone))}`;
  const [hours, rest] = [Math.floor(minutes / 60), minutes % 60];
  const long = [
    ...(hours === 0 ? [] : [hours === 1 ? '1 ora' : `${hours} ore`]),
    ...(rest === 0 ? [] : [rest === 1 ? '1 minuto' : `${rest} minuti`]),
  ];
  return `${when} (${long.join(' e ')} in auto).`;
}

/**
 * @param report - the report of the day.
 * @param today - the day it is there.
 * @returns a line on what is to do by today, and one on what is late; none when there is nothing.
 */
function deadlineLines({ deadlines }: Report, today: string): string[] {
  const titles = (isThen: (day: string) => boolean): string =>
    deadlines
      .filter(({ day, doneAt }) => doneAt === null && isThen(day))
      .map(({ title }) => title)
      .join(', ');
  const [due, late] = [titles(day => day === today), titles(day => day < today)];
  return [...(due ? [`Scade oggi: ${due}.`] : []), ...(late ? [`In ritardo: ${late}.`] : [])];
}

/**
 * @param report - the report of the day.
 * @param today - the day it is there.
 * @returns a line for each parcel that arrives today, and for each whose last days to pick it up are these.
 */
function parcelLines({ parcels }: Report, today: string): string[] {
  return parcels
    .filter(({ arrivedAt }) => arrivedAt === null)
    .flatMap(({ title, day, where, keptUntil, ...hours }) => {
      const last = keptUntil === null ? undefined : CONSTANTS.NEAR_DAYS[daysBetween(today, keptUntil)];
      return [
        ...(day === today ? [`Pacco in arrivo oggi: ${title}${betweenHours(hours)}.`] : []),
        ...(last === undefined ? [] : [`Da ritirare entro ${last}: ${title}${where === null ? '' : `, ${where}`}.`]),
      ];
    });
}

/**
 * @param parcel - the hours it arrives between.
 * @returns them, as they end a sentence: `, tra le 10 e le 13`, `, dopo le 10`, `, entro le 13`; empty when nobody says.
 */
function betweenHours({ from, to }: Pick<Parcel, 'from' | 'to'>): string {
  if (from !== null && to !== null) return `, tra ${theHour(from)} e ${theHour(to)}`;
  if (from !== null) return `, dopo ${theHour(from)}`;
  return to === null ? '' : `, entro ${theHour(to)}`;
}

/**
 * @param clock - an hour of the day, as `HH:MM`.
 * @returns it with its article: `le 10`, `le 9:30`, `l’1`.
 */
function theHour(clock: string): string {
  const hour = clock.replace(/^0/, '').replace(':00', '');
  return /^1(?:$|:)/.test(hour) ? `l’${hour}` : `le ${hour}`;
}

/**
 * @param report - the report of the day.
 * @param today - the day it is there.
 * @param timeZone - the zone of the place.
 * @returns a line for a trip that begins today or tomorrow, and one for each stay whose last days to cancel are these.
 */
function tripLines({ trips, writtenAt }: Report, today: string, timeZone: string): string[] {
  return trips.flatMap(({ name, firstDay, stays, place }) => {
    const leaving = [today, addDays(today, 1)].indexOf(firstDay);
    return [
      ...(leaving === -1 ? [] : [`${leaving === 0 ? 'Oggi' : 'Domani'} si parte: ${name}.`]),
      ...stays.flatMap(stay => {
        if (stay.cancelBy === null) return [];
        const day = CONSTANTS.NEAR_DAYS[daysBetween(today, stay.cancelBy)];
        const end = startOfDay(addDays(stay.cancelBy, 1), place.timeZone);
        if (day === undefined || end <= writtenAt) return [];
        // Where the clocks are ahead that day is over while it still goes on here: the hour counts too.
        const hour = dayAt(end, timeZone) > stay.cancelBy ? '' : ` al${theHour(timeAt(end, timeZone))}`;
        return [`${stay.name}: puoi disdire gratis fino a ${day}${hour}.`];
      }),
    ];
  });
}

/**
 * @param report - the report of the day.
 * @returns a line on the services at home that do not answer, or on who watches them when it does not say; none when all
 * is well, or nobody watches them.
 */
function houseLines({ house, writtenAt }: Report): string[] {
  if (house === null) return [];
  const isFresh = house.readAt !== null && writtenAt.getTime() - house.readAt.getTime() <= CONSTANTS.HOUSE.FRESH_MS;
  if (!isFresh) return ['Uptime Kuma non risponde.'];
  const services = house.groups.flatMap(group => group.services);
  if (services.length > 0 && services.every(({ state }) => state === 'unwatched')) {
    return ['Uptime Kuma non controlla più i servizi.'];
  }
  const stopped = services.filter(({ state }) => state === 'down');
  // The same service can be in more than one group.
  const names = [...new Set(stopped.map(({ name }) => name))];
  return names.length === 0 ? [] : [`Non ${names.length === 1 ? 'risponde' : 'rispondono'}: ${names.join(', ')}.`];
}
