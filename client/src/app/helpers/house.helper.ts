import { CONSTANTS, PAUSES } from '@constants';
import type { House, HousePage, HouseTile, Report, RowSection, ServiceGroup, WindowLight } from '@models';
import { isFresh, updatedOf } from './freshness.helper';
import { groupLineOf, houseWordsOf, isStopped, isUnwatched } from './house-words.helper';
import { isBoxDay, parcelRowsOf, parcelWordsOf } from './parcels.helper';
import { zoneOf } from './report.helper';
import { sinceWhen, wallClockOf } from './wall-clock.helper';

/**
 * Makes the page of home: the services there, and the parcels.
 *
 * @param report - the report.
 * @param now - the moment it is.
 * @returns the page; without a status page it is of the parcels alone.
 */
export function housePageOf(report: Report, now: number): HousePage {
  const timeZone = zoneOf(report);
  const { house, parcels } = report;
  const { day: today } = wallClockOf(now, timeZone);
  const windows = windowsOf(house, now);
  const pause = isHousePaused(report) ? PAUSES.HOUSE : undefined;
  const page = {
    words: pause?.words ?? houseWordsOf(house, now, timeZone, parcelWordsOf(parcels, today)),
    pause,
    windows,
    hasBox: isBoxDay(parcels, today),
    parcels: parcelRowsOf(parcels, today),
    noParcels: report.hasAssistant ? CONSTANTS.PARCELS.NONE : PAUSES.PARCELS,
  };
  if (!house) return { ...page, fact: undefined, services: undefined, updated: undefined, address: undefined };
  const { address, groups, readAt } = house;
  const lit = windows.filter(light => light === 'lit').length;
  const isKnown = groups.length > 0 && isFresh(house, now);
  return {
    ...page,
    fact: isKnown
      ? { title: `${lit} ${lit === 1 ? 'luce' : 'luci'} su ${windows.length}`, text: 'una finestra per servizio' }
      : undefined,
    // Of what nobody has seen since, how long it lasts is counted up to when it was seen.
    services:
      readAt === undefined || groups.length === 0
        ? undefined
        : servicesOf(groups, windows, isKnown ? now : readAt, timeZone),
    updated: updatedOf(house, now, timeZone),
    address,
  };
}

/**
 * Makes the tile of home.
 *
 * @param report - the report.
 * @param now - the moment it is.
 * @returns how the services are and which parcel comes next, and what the house is drawn with.
 */
export function houseTileOf(report: Report, now: number): HouseTile {
  const { house, parcels } = report;
  const timeZone = zoneOf(report);
  const { day: today } = wallClockOf(now, timeZone);
  const next = parcelWordsOf(parcels, today)?.lead;
  const nothing = isHousePaused(report) ? CONSTANTS.PAUSED : CONSTANTS.PARCELS.NOTHING.lead;
  const lines = house === undefined ? [next ?? nothing] : [stateOf(house, now, timeZone), next];
  return {
    line: lines
      .filter(line => line !== undefined)
      .join(' ')
      .replace(/\.$/, ''),
    windows: windowsOf(house, now),
    hasBox: isBoxDay(parcels, today),
  };
}

/**
 * Says whether home has nothing to show: no status page is connected, no parcel was written, and nobody can write one.
 *
 * @param report - the report.
 * @returns whether it waits, with what else needs an assistant.
 */
export function isHousePaused({ house, parcels, hasAssistant }: Report): boolean {
  return house === undefined && parcels.length === 0 && !hasAssistant;
}

/**
 * @param house - the services.
 * @param now - the moment it is.
 * @param timeZone - the time zone of the place.
 * @returns how they are, or when somebody last said so.
 */
function stateOf(house: House, now: number, timeZone: string): string {
  if (isFresh(house, now)) return houseWordsOf(house, now, timeZone, undefined).lead;
  const { readAt } = house;
  return readAt === undefined ? 'Uptime Kuma non risponde.' : `Ultima risposta ${sinceWhen(readAt, now, timeZone)}.`;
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
  return house.groups.map(group => {
    if (!isFresh(house, now) || isUnwatched(group)) return 'unknown';
    return isStopped(group) ? 'unlit' : 'lit';
  });
}
