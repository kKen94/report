import { CONSTANTS } from '@constants';
import type { NoticePayload, Report } from '@models';
import { dayAt, timeAt } from './zoned-time.helper.ts';

/**
 * Writes the morning notice: the sentence of the moment, then the first appointment and what is to do by today.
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
  return noticeOf(title, [...appointmentLines(report, today, timeZone), ...deadlineLines(report, today)].join('\n'));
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
  const list = days.find(({ day }) => day === today)?.appointments ?? [];
  const next = list.find(appointment => !appointment.allDay && appointment.start >= writtenAt);
  const whole = list.filter(({ allDay }) => allDay).map(({ title }) => title);
  if (next === undefined || next.allDay)
    return [whole.length > 0 ? `Oggi: ${whole.join(', ')}.` : 'Nessun impegno oggi.'];
  const clock = timeAt(next.start, timeZone).replace(/^0/, '');
  const others = list.filter(({ allDay }) => !allDay).length - 1;
  const more = others > 0 ? `, e ${others === 1 ? 'un altro impegno' : `altri ${others} impegni`}` : '';
  return [...(whole.length > 0 ? [`Oggi: ${whole.join(', ')}.`] : []), `Alle ${clock} ${next.title}${more}.`];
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
