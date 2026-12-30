import { describe, expect, it } from 'vitest';
import { dayRowsOf } from '../../app/helpers/weather-days.helper';
import { MEASURES } from '../mocks/measures.mock';
import { ROME } from '../mocks/place.mock';
import { atHourOf, sampleReport, sampleWeather } from '../support/sample-report';
import { weatherOf, withHours } from '../support/sample-weather';

describe('Given the weather of the next days', () => {
  const weather = weatherOf(sampleReport({ weather: withHours(sampleWeather(), () => MEASURES) }));

  it('Then each has its temperatures among those of all of them', () => {
    expect.assertions(3);

    const rows = dayRowsOf(weather, atHourOf(10), ROME);

    expect(rows.map(({ name }) => name)).toEqual(['Domani', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica']);
    // From the lowest, −1°, to the highest, 13°.
    expect(rows[0]).toMatchObject({
      day: '2026-12-29',
      name: 'Domani',
      icon: 'cloud',
      word: 'nuvole',
      low: '−1°',
      high: '8°',
      range: { from: 0, size: (9 / 14) * 100 },
    });
    expect(rows.at(-1)?.range).toEqual({ from: (5 / 14) * 100, size: (9 / 14) * 100 });
  });

  it('Then each has its own hours, with the one the sun rises in, and what there is to know', () => {
    expect.assertions(4);

    const [tomorrow] = dayRowsOf(weather, atHourOf(10), ROME);

    expect(tomorrow?.hours.map(({ label }) => label)).toEqual(Array.from({ length: 24 }, (_, hour) => String(hour)));
    expect(tomorrow?.hours[0]?.from).toBe(atHourOf(24));
    expect(tomorrow?.morning).toBe(atHourOf(24 + 7));
    expect(tomorrow?.facts.map(({ id }) => id)).toEqual(['dry', 'wind', 'feels', 'damp', 'rays', 'light']);
  });

  it('Then at midnight the day that begins is today, and the one after it is tomorrow', () => {
    expect.assertions(1);

    expect(dayRowsOf(weather, atHourOf(24), ROME)[0]).toMatchObject({ day: '2026-12-30', name: 'Domani' });
  });

  it('Then a sunrise as an hour begins is in that hour', () => {
    expect.assertions(1);
    const sun = { rise: atHourOf(24 + 7), set: atHourOf(24 + 17), twilight: 30 * 60_000 };
    const days = weather.days.map(day => ({ ...day, sun }));

    expect(dayRowsOf({ ...weather, days }, atHourOf(10), ROME)[0]?.morning).toBe(sun.rise);
  });

  it('Then one the forecast has no hours of has nothing to open', () => {
    expect.assertions(1);

    expect(dayRowsOf(weather, atHourOf(10), ROME).at(-1)).toMatchObject({ hours: [], morning: undefined, facts: [] });
  });

  it('Then one without a sunrise has its hours, and no morning', () => {
    expect.assertions(1);
    const days = weather.days.map(day => ({ ...day, sun: 'never' as const }));

    const rows = dayRowsOf({ ...weather, days }, atHourOf(10), ROME).slice(0, 2);

    expect(rows.map(({ hours, morning }) => [hours.length, morning])).toEqual([
      [24, undefined],
      [24, undefined],
    ]);
  });

  it.each([
    ['all alike have a bar that can be drawn', 5, 0],
    ['a degree apart have it full', 6, 100],
  ])('Then days %s', (_case, high, size) => {
    expect.assertions(1);
    const days = weather.days.map(day => ({ ...day, low: 5, high }));

    expect(dayRowsOf({ ...weather, days }, atHourOf(10), ROME)[0]?.range).toEqual({ from: 0, size });
  });

  it('Then one whose temperatures nobody knows has no bar', () => {
    expect.assertions(2);
    const [today, ...others] = weather.days.slice(0, 4);
    const alike = others.map((day, index) => ({
      ...day,
      low: index === 0 ? undefined : 5,
      high: index === 1 ? undefined : 5,
    }));

    const rows = dayRowsOf({ ...weather, days: [...(today ? [today] : []), ...alike] }, atHourOf(10), ROME);

    expect(rows.map(({ low, high }) => [low, high])).toEqual([
      ['–', '5°'],
      ['5°', '–'],
      ['5°', '5°'],
    ]);
    expect(rows.map(({ range }) => range)).toEqual([undefined, undefined, { from: 0, size: 0 }]);
  });

  it('Then in a report without the day it is, the first one is not called tomorrow', () => {
    expect.assertions(1);

    expect(dayRowsOf({ ...weather, days: weather.days.slice(2) }, atHourOf(10), ROME)[0]?.name).toBe('Mercoledì');
  });
});
