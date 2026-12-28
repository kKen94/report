import { describe, expect, it } from 'vitest';
import { CONSTANTS } from '@constants';
import { momentOf, todayOf } from '@helpers';
import { HOUSE } from '../mocks/house.mock';
import { BOOTS } from '../mocks/parcel.mock';
import { TRIP } from '../mocks/trip.mock';
import { appointment, atHourOf, sampleAnswer, sampleReport, sampleWeather } from '../support/sample-report';

/**
 * @param text - a text with the spaces that keep two words on a line.
 * @returns it with ordinary ones, to be read here.
 */
function plain(text: string | undefined): string | undefined {
  return text?.replaceAll('\u00a0', ' ');
}

describe('Given the page of the day', () => {
  const report = sampleReport({
    weather: sampleWeather(['cloud', 14], ['rain', 4], ['cloud', 1]),
    days: [{ day: '2026-12-28', appointments: [appointment('Cena', [20, 22])] }],
    deadlines: [
      { id: 1, title: 'Pagare il bollo', day: '2026-12-29', done: false },
      { id: 2, title: 'Libri', day: '2026-12-30', done: true },
    ],
  });

  it('Then it says the day and the place, and all the rest of the minute it is', () => {
    expect.assertions(2);

    const today = todayOf(report, [], atHourOf(10));

    expect(today).toMatchObject({
      title: 'Lunedì 28 dicembre, Borgo',
      minutes: 600,
      line: { isTomorrow: false },
      soon: [{ mark: 'rain' }, { mark: 'appointment' }],
      agenda: { words: { rest: 'poi Cena.' } },
      deadlines: { line: 'Pagare il bollo domani', done: [false, true] },
      trips: { line: 'Nessun viaggio in vista' },
      house: { line: 'Nessun pacco in arrivo' },
      tiles: ['agenda', 'deadlines', 'news', 'trips', 'house'],
      paused: [{ label: 'Soldi' }, { label: 'Salute' }],
    });
    expect([today.hours.length, today.days.length, plain(today.updated)]).toEqual([12, 6, 'Aggiornato alle 9:45']);
  });

  it.each([
    ['nothing to say of home', {}, ['agenda', 'news'], ['Scadenze', 'Pacchi', 'Viaggi', 'Soldi', 'Salute']],
    ['the services at home', { house: HOUSE }, ['agenda', 'house', 'news'], ['Scadenze', 'Viaggi', 'Soldi', 'Salute']],
    [
      'a parcel written before',
      { parcels: [BOOTS] },
      ['agenda', 'house', 'news'],
      ['Scadenze', 'Viaggi', 'Soldi', 'Salute'],
    ],
  ])('Then without an assistant, and with %s, the rest is among what waits', (_case, change, tiles, paused) => {
    expect.assertions(2);

    const today = todayOf(sampleReport({ assistant: false, ...change }), [], atHourOf(10));

    expect(today.tiles).toEqual(tiles);
    expect(today.paused.map(({ label }) => label)).toEqual(paused);
  });

  it.each([
    [
      'a deadline',
      { deadlines: [{ id: 3, title: 'Sapone', day: '2026-12-29', done: false }] },
      'Sapone domani',
      'In pausa',
    ],
    ['a trip', { trips: [TRIP] }, 'In pausa', 'Giro dell’isola tra 40 giorni. Là sono le\u00a08:00'],
  ])(
    'Then without an assistant, and with %s written before, every tile is there, and says what it waits for',
    (_case, change, due, trip) => {
      expect.assertions(2);

      const today = todayOf(sampleReport({ assistant: false, ...change }), [], atHourOf(10));

      expect(today).toMatchObject({
        tiles: CONSTANTS.TILES.ALL,
        deadlines: { line: due },
        trips: { line: trip },
        house: { line: 'In pausa' },
      });
      expect(today.paused.map(({ label }) => label)).toEqual(['Soldi', 'Salute']);
    },
  );

  it.each([
    ['the stations that have put the weather right', { ...sampleWeather(), stations: 12 }, 12],
    ['none, when none has', sampleWeather(), undefined],
  ])('Then it counts %s', (_case, weather, stations) => {
    expect.assertions(1);

    expect(todayOf(sampleReport({ weather }), [], atHourOf(10)).stations).toBe(stations);
  });

  it('Then in the evening what comes next is tomorrow’s', () => {
    expect.assertions(1);

    expect(todayOf(report, [], atHourOf(19)).soon).toEqual([]);
  });

  it('Then without a forecast there is the rest', () => {
    expect.assertions(1);

    expect(todayOf(sampleReport({ weather: undefined, place: undefined }), [], atHourOf(10))).toMatchObject({
      title: 'Lunedì 28 dicembre',
      line: undefined,
      soon: [],
      hours: [],
      days: [],
      updated: undefined,
    });
  });

  it('Then its hours are the ones of the place', () => {
    expect.assertions(1);
    const { place } = sampleAnswer();
    const far = sampleReport({ ...(place && { place: { ...place, name: 'Tokyo', timeZone: 'Asia/Tokyo' } }) });

    // Five in the afternoon in Rome is one in the morning of the day after, there.
    expect(todayOf(far, [], atHourOf(17))).toMatchObject({ title: 'Martedì 29 dicembre, Tokyo', minutes: 60 });
  });

  describe('When a moment of it is looked at', () => {
    it.each([
      ['now, by day', 10, undefined, 'Grigio ma asciutto.', 'Adesso 6°, nuvole', 'cloud'],
      ['another hour', 10, 14.5, 'Grigio ma asciutto.', '6°, pioggia alle 14:30', 'rain'],
      ['now, after the sunset', 18.5, undefined, 'Notte nuvolosa.', 'Domani, da −1° a 8°', 'cloud'],
      ['another hour, after the sunset', 18.5, 30, 'Notte nuvolosa.', '6°, nuvole alle 6', 'cloud'],
    ])('Then of %s it says the sky, the words and the weather', (_case, now, peek, lead, reading, condition) => {
      expect.assertions(3);

      const moment = momentOf(report, atHourOf(now), peek === undefined ? undefined : atHourOf(peek));

      expect(moment.words.lead).toBe(lead);
      expect(plain(moment.reading)).toBe(reading);
      expect(moment.sky.condition).toBe(condition);
    });

    it.each([
      ['without a forecast', sampleReport({ weather: undefined }), 10],
      ['of an hour it does not reach', report, 24 * 3 + 1],
      ['without sentences', sampleReport({ weather: { ...sampleWeather(), headlines: [] } }), 10],
    ])('Then %s it says that it does not know', (_case, unknown, hour) => {
      expect.assertions(1);

      expect(momentOf(unknown, atHourOf(hour), undefined).words).toEqual(CONSTANTS.NO_HEADLINE);
    });

    it('Then an hour nobody knows has no weather to say', () => {
      expect.assertions(2);
      const unknown = sampleReport({ weather: undefined });

      expect(momentOf(unknown, atHourOf(10), undefined).reading).toBe('Adesso');
      expect(plain(momentOf(unknown, atHourOf(10), atHourOf(12)).reading)).toBe('alle 12');
    });
  });
});
