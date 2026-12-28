import { CONSTANTS } from '@constants';
import type { House, HousePage, HouseTile, Report, RowSection, ServiceGroup, WindowLight } from '@models';
import { groupLineOf, houseWordsOf, isFresh, isStopped } from './house-words.helper';
import { zoneOf } from './report.helper';
import { sinceWhen } from './wall-clock.helper';

/**
 * Makes the page of the services at home.
 *
 * @param report - the report.
 * @param now - the moment it is.
 * @returns the page; without a status page, that one is needed.
 */
export function housePageOf(report: Report, now: number): HousePage {
  const timeZone = zoneOf(report);
  const { house } = report;
  const windows = windowsOf(house, now);
  const words = houseWordsOf(house, now, timeZone);
  if (!house) return { words, windows, fact: undefined, services: undefined, updated: undefined, address: undefined };
  const { address, groups, readAt } = house;
  const lit = windows.filter(light => light === 'lit').length;
  const isKnown = windows.every(light => light !== 'unknown');
  const when = readAt === undefined ? undefined : sinceWhen(readAt, now, timeZone);
  return {
    words,
    windows,
    fact: isKnown
      ? { title: `${lit} ${lit === 1 ? 'luce' : 'luci'} su ${windows.length}`, text: 'una finestra per servizio' }
      : undefined,
    // Of what nobody has seen since, how long it lasts is counted up to when it was seen.
    services:
      readAt === undefined || groups.length === 0
        ? undefined
        : servicesOf(groups, windows, isKnown ? now : readAt, timeZone),
    updated: when && `${isFresh(house, now) ? 'Aggiornato' : 'Com’era'} ${when}`,
    address,
  };
}

/**
 * Makes the tile of the services at home.
 *
 * @param report - the report.
 * @param now - the moment it is.
 * @returns the line, and the windows of the house.
 */
export function houseTileOf(report: Report, now: number): HouseTile {
  const { house } = report;
  const timeZone = zoneOf(report);
  const windows = windowsOf(house, now);
  if (!house) return { line: 'Nessun controllo collegato', windows };
  if (isFresh(house, now)) return { line: houseWordsOf(house, now, timeZone).lead.replace(/\.$/, ''), windows };
  const { readAt } = house;
  const line =
    readAt === undefined ? 'Uptime Kuma non risponde' : `Ultima risposta ${sinceWhen(readAt, now, timeZone)}`;
  return { line, windows };
}

/**
 * @param groups - the groups of the services.
 * @param windows - the window of each group.
 * @param seen - the moment they were so.
 * @param timeZone - the time zone of the place.
 * @returns the list of the groups, each with its window and with what does not answer.
 */
function servicesOf(
  groups: readonly ServiceGroup[],
  windows: readonly WindowLight[],
  seen: number,
  timeZone: string,
): RowSection {
  return {
    id: 'services',
    title: 'Servizi',
    rows: groups.map((group, index) => ({
      id: `${index} ${group.name}`,
      icon: 'window',
      light: windows[index],
      title: group.name,
      detail: groupLineOf(group, seen, timeZone),
    })),
  };
}

/**
 * @param house - the services.
 * @param now - the moment it is.
 * @returns a window for each group; a few that say nothing, until somebody says how many the groups are.
 */
function windowsOf(house: House | undefined, now: number): WindowLight[] {
  if (!house || house.groups.length === 0) return Array.from({ length: CONSTANTS.HOUSE.WINDOWS }, () => 'unknown');
  const isKnown = isFresh(house, now);
  return house.groups.map(group => (isKnown ? (isStopped(group) ? 'unlit' : 'lit') : 'unknown'));
}
