import { describe, expect, it } from 'vitest';
import type { LightRow, ReportAnswer, TripAnswer } from '@models';
import { lightRowsOf } from '../../app/helpers/trip-light.helper';
import { ISLAND, NORTH, SOUTH, TOWN } from '../mocks/place.mock';
import { HERE } from '../mocks/position.mock';
import { LATE_SUNSET } from '../mocks/sun.mock';
import { TRIP } from '../mocks/trip.mock';
import { atHourOf, sampleReport, sampleWeather } from '../support/sample-report';

/**
 * @param change - what is different in the trip.
 * @param report - what is different in the report.
 * @param now - the moment it is: ten of the sample Monday.
 * @returns the light of the places, with the spaces that keep two words on a line made ordinary.
 */
function rowsOf(change: Partial<TripAnswer>, report: Partial<ReportAnswer> = {}, now = atHourOf(10)): LightRow[] {
  const sample = sampleReport({ ...report, trips: [{ ...TRIP, ...change }] });
  const [trip] = sample.trips;
  const rows = trip ? lightRowsOf(sample, trip, now) : [];
  return rows.map(row => ({ ...row, label: row.label.replaceAll('\u00a0', ' ') }));
}

/**
 * @param row - the light of a place.
 * @returns where its last spell ends on the bar.
 */
function endOf(row: LightRow | undefined): number {
  const last = row?.spells.at(-1);
  return last ? last.from + last.size : 0;
}

describe('Given the light of the day here and there', () => {
  it('Then each place has its hour, its light and its weather, and there how far its clocks are', () => {
    expect.assertions(4);

    const [here, there, ...others] = rowsOf({ weather: sampleWeather(['shower', 72]) });

    expect(others).toEqual([]);
    expect(here).toMatchObject({
      name: 'Borgo',
      hour: '10:00',
      length: '8 ore e\u00a050 di luce',
      label: 'Il sole sorge alle 7:50 e cala alle 16:40',
      detail: '6°, nuvole',
    });
    expect([here?.at, here?.spells[0]?.from, here?.spells[0]?.size].map(share => share?.toFixed(1))).toEqual([
      '41.7',
      '32.6',
      '36.8',
    ]);
    expect(there).toMatchObject({ name: 'Isola', hour: '8:00', detail: '6°, pioggia leggera, 2 ore indietro' });
  });

  it.each<[string, Partial<TripAnswer>, string]>([
    ['on the same clocks', { place: NORTH }, ''],
    ['half an hour off', { place: { ...ISLAND, timeZone: 'Asia/Kolkata' } }, '4 ore e\u00a030 avanti'],
    ['far ahead', { place: { ...ISLAND, timeZone: 'Pacific/Kiritimati' } }, '13 ore avanti'],
    ['still in the day before', { place: { ...ISLAND, timeZone: 'Pacific/Honolulu' } }, '11 ore indietro'],
    ['an hour behind', { place: { ...ISLAND, timeZone: 'Europe/Lisbon' } }, '1 ora indietro'],
  ])('Then a place %s is «%3$s»', (_case, change, detail) => {
    expect.assertions(1);

    expect(rowsOf(change)[1]?.detail).toBe(detail);
  });

  it.each<[string, Partial<TripAnswer>, Partial<ReportAnswer>]>([
    ['once the report is for it', { place: TOWN }, {}],
    ['once it is for a point next to it', { place: TOWN }, { place: HERE }],
    ['until somebody says where here is', {}, { place: undefined, weather: undefined }],
  ])('Then there is the place of the trip alone %s', (_case, change, report) => {
    expect.assertions(1);

    expect(rowsOf(change, report).map(({ detail }) => detail)).toEqual(['']);
  });

  it('Then a point nobody could name begins with a capital letter, as the towns do', () => {
    expect.assertions(1);

    expect(rowsOf({}, { place: { ...HERE, name: 'qui' } }).map(({ name }) => name)).toEqual(['Qui', 'Isola']);
  });

  it.each([
    [NORTH, 'Il sole non sorge', 'Buio tutto il giorno', []],
    [SOUTH, 'Il sole non cala', 'Luce tutto il giorno', [{ from: 0, size: 100 }]],
  ])('Then near a pole there is no light, or nothing else', (place, length, label, spells) => {
    expect.assertions(1);

    expect(rowsOf({ place })[1]).toMatchObject({ length, label, spells });
  });

  it('Then a sun that rises before midnight has light from the beginning of the bar, and again at its end', () => {
    expect.assertions(3);
    // Clocks an hour behind Greenwich, where the sun is almost an hour ahead of it.
    const place = { ...LATE_SUNSET, timeZone: 'Etc/GMT+1' };

    const [, there] = rowsOf({ place }, {}, Date.parse('2027-06-05T10:00:00Z'));

    expect(there?.spells.map(({ from }) => from > 0)).toEqual([false, true]);
    expect(endOf(there)).toBe(100);
    expect(there?.label).toMatch(/^Il sole sorge alle 2[23]:\d\d e cala alle 2[01]:\d\d$/);
  });

  it('Then a sun that sets after midnight has light until the end of the bar, and at its beginning', () => {
    expect.assertions(4);

    const [, there] = rowsOf({ place: LATE_SUNSET }, {}, Date.parse('2027-06-09T10:00:00Z'));

    expect(there?.spells.map(({ from }) => from > 0)).toEqual([false, true]);
    // The one of the day before sets at 0:25.
    expect(there?.spells[0]?.size).toBeCloseTo((25 / 1_440) * 100, 5);
    expect(endOf(there)).toBe(100);
    expect(there?.label).toBe('Il sole sorge all’1:41 e cala alle 0:31');
  });
});
