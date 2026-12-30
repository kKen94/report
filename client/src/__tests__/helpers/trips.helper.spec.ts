import { describe, expect, it } from 'vitest';
import { CONSTANTS } from '@constants';
import { tripsPageOf } from '@helpers';
import { tripsTileOf } from '../../app/helpers/trips.helper';
import { ISLAND, NORTH } from '../mocks/place.mock';
import { TRIP, TRIP_GOING_ON } from '../mocks/trip.mock';
import { atHourOf, sampleReport, sampleWeather } from '../support/sample-report';

describe('Given the page of the trips', () => {
  it('Then it is of the first one that is not over', () => {
    expect.assertions(3);
    const over = { ...TRIP, id: 7, name: 'Finito', firstDay: '2026-12-20', lastDay: '2026-12-27' };
    const weather = sampleWeather(['clear', 72]);

    const page = tripsPageOf(sampleReport({ trips: [over, { ...TRIP, weather }] }), atHourOf(12.25), false);

    expect(page).toMatchObject({
      words: { lead: 'Giro dell’isola tra 40 giorni.' },
      note: 'Prenotazione ABC123',
      hint: undefined,
      // The forecast does not reach it.
      days: [],
    });
    expect(page.lights.map(({ name }) => name)).toEqual(['Borgo', 'Isola']);
    expect([page.way?.toFixed(2), page.updated?.replaceAll('\u00a0', ' ')]).toEqual(['0.50', 'Aggiornato alle 9:45']);
  });

  it('Then once there it has the weather of the days that are left, and says how to have the hours of there', () => {
    expect.assertions(5);
    const trips = [{ ...TRIP_GOING_ON, weather: { ...sampleWeather(), stations: 5 } }];

    const page = tripsPageOf(sampleReport({ trips }), atHourOf(10), false);

    expect(page.days.map(({ day }) => day)).toEqual(['2026-12-29', '2026-12-30']);
    expect(page.stations).toBe(5);
    expect(page.hint).toBe('Quando arrivi dimmi dove sei, nelle impostazioni: le ore diventano quelle di là.');
    // A device that is followed says it by itself.
    expect(tripsPageOf(sampleReport({ trips }), atHourOf(10), true).hint).toBeUndefined();
    expect(tripsPageOf(sampleReport({ trips, place: ISLAND }), atHourOf(10), false).hint).toBeUndefined();
  });

  it('Then in a town next to it, whose hours are the same, there is nothing to choose', () => {
    expect.assertions(1);
    const report = sampleReport({ trips: [TRIP_GOING_ON], place: { ...ISLAND, id: 99, name: 'Altro porto' } });

    expect(tripsPageOf(report, atHourOf(10), false).hint).toBeUndefined();
  });

  it('Then of two that go on together it is of the one begun last, and then of the other', () => {
    expect.assertions(2);
    const long = { ...TRIP_GOING_ON, id: 5, name: 'Mesi in viaggio', firstDay: '2026-11-01', lastDay: '2027-01-31' };
    const names = (hour: number): string[] => {
      const page = tripsPageOf(
        sampleReport({ trips: [long, TRIP_GOING_ON, { ...TRIP, id: 6 }] }),
        atHourOf(hour),
        false,
      );
      return [page.words.lead, ...page.sections.map(({ title }) => title)];
    };

    expect(names(10)).toEqual([
      'Giro dell’isola, giorno 2 di 4.',
      'Dove dormi',
      'Mesi in viaggio',
      'Giro dell’isola',
      'Senza rete',
    ]);
    // Once the short one is over, read without a network.
    expect(names(10 + 3 * 24)[0]).toBe('Mesi in viaggio, giorno 61 di 92.');
  });

  it.each([
    ['begins tomorrow', '2026-12-29', '2026-12-30', undefined, ['2026-12-29', '2026-12-30']],
    ['begins today', '2026-12-28', '2026-12-29', expect.stringContaining('Quando arrivi'), ['2026-12-29']],
    ['ends today', '2026-12-26', '2026-12-28', expect.stringContaining('Quando arrivi'), []],
  ])('Then of one that %s it has the days that are of the trip', (_case, firstDay, lastDay, hint: unknown, days) => {
    expect.assertions(3);
    const trip = { ...TRIP_GOING_ON, firstDay, lastDay, weather: sampleWeather() };

    const page = tripsPageOf(sampleReport({ trips: [trip] }), atHourOf(10), false);

    expect(page.words.lead).toMatch(/^Giro dell’isola, /);
    expect(page.hint).toEqual(hint);
    expect(page.days.map(({ day }) => day)).toEqual(days);
  });

  it('Then without a forecast it has the light all the same, which is computed', () => {
    expect.assertions(2);

    const page = tripsPageOf(sampleReport({ trips: [TRIP] }), atHourOf(14), false);

    expect([page.updated, page.days]).toEqual([undefined, []]);
    expect(page.way).toBeGreaterThan(0.2);
  });

  it.each([
    ['here', sampleReport({ trips: [] }), 12.25, 0.5],
    ['here, by night', sampleReport({ trips: [] }), 22, undefined],
    ['nowhere yet', sampleReport({ trips: [], place: undefined }), 22, 0.5],
  ])('Then without a trip it says how to have one, with the sun of %s', (_case, report, hour, way) => {
    expect.assertions(2);

    const page = tripsPageOf(report, atHourOf(hour), false);

    expect(page).toMatchObject({ words: CONSTANTS.NO_TRIP, lights: [], sections: [] });
    expect(page.way === undefined ? undefined : Number(page.way.toFixed(2))).toBe(way);
  });
});

describe('Given the tile of the trips', () => {
  it('Then it says how far the next one is, with the hour and the sun of there', () => {
    expect.assertions(3);

    const tile = tripsTileOf(sampleReport({ trips: [TRIP] }), atHourOf(8.5));

    expect(tile.words).toEqual({ lead: 'Giro dell’isola tra 40 giorni.', rest: '' });
    expect(tile.details.map(line => line.replaceAll('\u00a0', ' '))).toEqual(['Là sono le 6:30']);
    expect(tile.way).toBeUndefined();
  });

  it('Then where the clocks are the same as here there is nothing to add', () => {
    expect.assertions(1);

    expect(tripsTileOf(sampleReport({ trips: [{ ...TRIP, place: NORTH }] }), atHourOf(8.5)).details).toEqual([]);
  });

  it('Then a stay about to cost comes first, also of a trip after the next one', () => {
    expect.assertions(1);
    const stays = [{ name: 'Rifugio', from: '2027-02-06', to: '2027-02-07', cancelBy: '2026-12-29' }];
    const trips = [
      { ...TRIP, firstDay: '2027-01-02', lastDay: '2027-01-03', stays: [] },
      { ...TRIP, id: 2, stays },
    ];

    expect(tripsTileOf(sampleReport({ trips }), atHourOf(10))).toMatchObject({
      words: { lead: 'Giro dell’isola tra 5 giorni.' },
      details: ['Rifugio: puoi disdire gratis fino a domani'],
    });
  });

  it.each([
    ['without one it says so', true, CONSTANTS.NO_TRIP],
    ['with nobody to write one it waits', false, CONSTANTS.PAUSED_WORDS],
  ])('Then %s, with the sun of here', (_case, assistant, words) => {
    expect.assertions(2);

    const tile = tripsTileOf(sampleReport({ trips: [], assistant }), atHourOf(12.25));

    expect(tile).toMatchObject({ words, details: [] });
    expect(tile.way).toBeCloseTo(0.5, 2);
  });
});
