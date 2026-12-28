import { CONSTANTS } from '@constants';
import type { Parcel, Sentence, TickRow } from '@models';
import { dayIn, daysBetween, inDays } from './days.helper';
import { capitalOf, inLetters, shortOf } from './words.helper';

/**
 * Lists the parcels, each with how far it is.
 *
 * @param parcels - the parcels, the nearest first.
 * @param today - the day it is, as `YYYY-MM-DD`.
 * @returns the rows, in the same order.
 */
export function parcelRowsOf(parcels: readonly Parcel[], today: string): TickRow[] {
  const steps = Object.keys(CONSTANTS.PARCELS.STEPS);
  return parcels.map(parcel => {
    const { id, title, step, arrived } = parcel;
    if (arrived) return { id, title, detail: 'Arrivato', isTicked: true };
    const road = steps.map((_each, index) => index <= steps.indexOf(step));
    return { id, title, detail: detailOf(parcel, today), isTicked: false, road };
  });
}

/**
 * Says what there is to know first of the parcels: what comes next. One that is late says it only when no other has a
 * day to come, or it would be all there is to read until somebody ticks it.
 *
 * @param parcels - the parcels, the nearest first.
 * @param today - the day it is, as `YYYY-MM-DD`.
 * @returns how many come next and when, `Un pacco domani.`, then what they are; nothing when none is on its way. The
 * number stays on the line of its parcels.
 */
export function parcelWordsOf(parcels: readonly Parcel[], today: string): Sentence | undefined {
  const left = parcels.filter(({ arrived }) => !arrived);
  const first =
    left.find(({ step, day = '', keptUntil = '' }) => (step === 'ready' ? keptUntil : day) >= today) ?? left[0];
  if (first === undefined) return undefined;
  const when = whenOf(first, today);
  const next = left.filter(parcel => whenOf(parcel, today) === when);
  const names = next.map(({ title }) => title.trim().replace(/\.+$/, '')).join(', ');
  return {
    lead: `${next.length === 1 ? 'Un\u00a0pacco' : `${capitalOf(inLetters(next.length))}\u00a0pacchi`} ${when}.`,
    // A name that was cut already ends with its dots.
    rest: `${capitalOf(shortOf(names, CONSTANTS.PARCELS.NAMES_LETTERS))}.`.replace('….', '…'),
  };
}

/**
 * @param parcels - the parcels.
 * @param today - the day it is, as `YYYY-MM-DD`.
 * @returns whether one of them comes home today, and not to a place where it is picked up; or has arrived: the api tells
 * of these only on the day they do.
 */
export function isBoxDay(parcels: readonly Parcel[], today: string): boolean {
  return parcels.some(({ arrived, day, where }) => arrived || (day === today && where === undefined));
}

/**
 * @param parcel - a parcel on its way.
 * @param today - the day it is.
 * @returns when it comes, in the words of a tile: `oggi`, `tra 3 giorni`, `in ritardo`, `da ritirare entro venerdì`.
 */
function whenOf({ step, day, keptUntil }: Parcel, today: string): string {
  if (step === 'ready') {
    return `da ritirare${keptUntil === undefined || keptUntil < today ? '' : ` entro ${dayIn(keptUntil, today)}`}`;
  }
  if (day === undefined) return 'in arrivo';
  return day < today ? 'in ritardo' : inDays(daysBetween(today, day));
}

/**
 * @param parcel - a parcel on its way.
 * @param today - the day it is.
 * @returns how far it is and what helps to get it, a sentence each.
 */
function detailOf(parcel: Parcel, today: string): string {
  const { where, courier, code, note } = parcel;
  const brought = [courier, code].filter(each => each !== undefined).join(', ');
  return [...reachOf(parcel, today), where, brought, note].filter(each => each !== undefined && each !== '').join('. ');
}

/**
 * @param parcel - a parcel on its way.
 * @param today - the day it is.
 * @returns the step it is at, and the day it arrives or has to be picked up by, when somebody said so.
 */
function reachOf({ step, day, from, to, keptUntil }: Parcel, today: string): string[] {
  const reached = CONSTANTS.PARCELS.STEPS[step];
  if (step === 'ready') {
    if (keptUntil === undefined) return [reached];
    return [`${keptUntil < today ? 'Andava ritirato' : 'Da ritirare'} entro ${dayIn(keptUntil, today)}`];
  }
  if (day === undefined) return [reached];
  return [
    reached,
    day < today ? `Doveva arrivare ${dayIn(day, today)}` : `Arriva ${dayIn(day, today)}${betweenHours(from, to)}`,
  ];
}

/**
 * @param from - the hour a parcel arrives after, as `HH:MM`; nothing when nobody says.
 * @param to - the hour it arrives before.
 * @returns them, as they end a sentence: `, tra le 10 e le 13`, `, dopo le 10`, `, entro le 13`.
 */
function betweenHours(from: string | undefined, to: string | undefined): string {
  if (from !== undefined && to !== undefined) return `, tra ${theHour(from)} e ${theHour(to)}`;
  if (from !== undefined) return `, dopo ${theHour(from)}`;
  return to === undefined ? '' : `, entro ${theHour(to)}`;
}

/**
 * @param clock - an hour of the day, as `HH:MM`.
 * @returns it with its article, on the same line: `le 10`, `le 9:30`, `l’1`.
 */
function theHour(clock: string): string {
  const hour = clock.replace(/^0/, '').replace(':00', '');
  return /^1(?:$|:)/.test(hour) ? `l’${hour}` : `le\u00a0${hour}`;
}
