import { CONSTANTS } from '@constants';
import type { House, Sentence, ServiceGroup } from '@models';
import { dateIn, daysBetween, weekdayOf } from './days.helper';
import { sinceWhen, wallClockOf } from './wall-clock.helper';
import { capitalOf, inLetters, shortOf } from './words.helper';

/**
 * Says how the services at home are, as a sentence does.
 *
 * @param house - the services, as the status page last said; nothing when none is connected.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place.
 * @param next - what there is to know first of the parcels; nothing when none is on its way.
 * @returns the sentence: what is down, or that all is well and what comes next, or that nobody knows.
 */
export function houseWordsOf(
  house: House | undefined,
  now: number,
  timeZone: string,
  next: Sentence | undefined,
): Sentence {
  const { NOT_CONNECTED, EMPTY, ALL_WELL, ALL_DOWN, ALL_UNWATCHED } = CONSTANTS.HOUSE;
  if (house === undefined) return next ?? NOT_CONNECTED;
  const { readAt, groups } = house;
  if (!isFresh(house, now)) {
    const rest =
      readAt === undefined ? 'Uptime Kuma non risponde.' : `L’ho sentita ${sinceWhen(readAt, now, timeZone)}.`;
    return { lead: 'Non so come sta casa.', rest };
  }
  const services = groups.flatMap(group => group.services);
  if (services.length === 0) return EMPTY;
  if (groups.every(group => isUnwatched(group))) return ALL_UNWATCHED;
  const stopped = groups.filter(group => isStopped(group));
  if (stopped.length === 0) return next === undefined ? ALL_WELL : { lead: ALL_WELL.lead, rest: next.lead };
  if (services.every(({ state }) => state === 'down')) return ALL_DOWN;
  return { lead: faultsOf(stopped.map(({ name }) => name)), rest: 'Il resto funziona.' };
}

/**
 * Says how a group of services is.
 *
 * @param group - the group.
 * @param now - the moment it was seen like this.
 * @param timeZone - the time zone of the place.
 * @returns what does not answer, or what is being worked on and what nobody looks at any more, or that all is well.
 */
export function groupLineOf({ name, services }: ServiceGroup, now: number, timeZone: string): string {
  const down = services.filter(({ state }) => state === 'down');
  const [first, second, ...others] = down;
  /** The name of a service before what there is to say of it; nothing when it is the name of the group, just above. */
  const say = (service: { name: string }, what: string): string =>
    capitalOf(services.length === 1 && service.name === name ? what : `${service.name} ${what}`);
  if (first === undefined) {
    const quiet = CONSTANTS.HOUSE.QUIET.flatMap(({ state, words }) => {
      const [one, ...more] = services.filter(service => service.state === state);
      if (one === undefined) return [];
      return [more.length === 0 ? say(one, words) : `${more.length + 1} ${words}`];
    });
    return quiet.length === 0 ? 'Tutto a posto' : quiet.join(', ');
  }
  if (others.length > 0) return `${down.length} su ${services.length} non rispondono`;
  if (second !== undefined) return `${first.name} e ${second.name} non rispondono`;
  return say(first, `non risponde${first.since === undefined ? '' : ` ${forHowLong(first.since, now, timeZone)}`}`);
}

/**
 * @param house - the services.
 * @param now - the moment it is.
 * @returns whether what the status page said still holds.
 */
export function isFresh({ readAt }: House, now: number): boolean {
  return readAt !== undefined && now - readAt <= CONSTANTS.HOUSE.FRESH_MS;
}

/**
 * @param group - a group of services.
 * @returns whether something in it is down.
 */
export function isStopped({ services }: ServiceGroup): boolean {
  return services.some(({ state }) => state === 'down');
}

/**
 * @param group - a group of services.
 * @returns whether nobody looks at anything in it any more.
 */
export function isUnwatched({ services }: ServiceGroup): boolean {
  return services.every(({ state }) => state === 'unwatched');
}

/**
 * @param names - the names of the groups with something down, one at least.
 * @returns how many they are, and which when they are few: `Un guasto: Foto.`, `Tre guasti in casa.`
 */
function faultsOf(names: readonly string[]): string {
  if (names.length > 2) return `${capitalOf(inLetters(names.length))} guasti in casa.`;
  const which = names.map(name => shortOf(name, CONSTANTS.HOUSE.NAME_LETTERS)).join(' e ');
  return `${names.length === 1 ? 'Un guasto' : 'Due guasti'}: ${which}.`;
}

/**
 * @param since - the moment it began.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place.
 * @returns for how long: `da poco`, `da 40 minuti`, `da un’ora`, `da 3 ore`, `da ieri`, `da giovedì`, `dal 4 gennaio`.
 */
function forHowLong(since: number, now: number, timeZone: string): string {
  const minutes = Math.floor((now - since) / CONSTANTS.MINUTE_MS);
  if (minutes < 2) return 'da poco';
  if (minutes < 60) return `da ${minutes} minuti`;
  const hours = Math.floor(minutes / 60);
  if (hours === 1) return 'da un’ora';
  if (hours < 24) return `da ${hours} ore`;
  const { day } = wallClockOf(since, timeZone);
  const days = daysBetween(day, wallClockOf(now, timeZone).day);
  if (days === 1) return 'da ieri';
  return days < 7 ? `da ${weekdayOf(day)}` : dateIn(day, 'dal');
}
