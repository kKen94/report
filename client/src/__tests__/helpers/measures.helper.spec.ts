import { describe, expect, it } from 'vitest';
import type { Measure, WeatherAnswer } from '@models';
import { measuresOf } from '../../app/helpers/measures.helper';
import { MEASURES } from '../mocks/measures.mock';
import { ROME } from '../mocks/place.mock';
import { atHourOf, sampleReport, sampleWeather } from '../support/sample-report';
import { weatherOf, withHours } from '../support/sample-weather';

/**
 * Measures the weather of the Monday of the samples.
 *
 * @param change - what every hour has that is different.
 * @param hour - the hour to look at.
 * @returns what it measures, by its kind, with ordinary spaces.
 */
function measuredAt(change: Partial<WeatherAnswer['hours'][number]>, hour = 10.5): Record<string, Measure> {
  const weather = weatherOf(sampleReport({ weather: withHours(sampleWeather(), () => ({ ...MEASURES, ...change })) }));
  const measures = measuresOf(weather, atHourOf(hour), ROME).map(measure => ({
    ...measure,
    title: measure.title.replaceAll('\u00a0', ' '),
    text: measure.text.replaceAll('\u00a0', ' '),
  }));
  return Object.fromEntries(measures.map(measure => [measure.kind, measure]));
}

describe('Given what the weather measures at a moment', () => {
  it('Then each has its number, what it means and what its drawing shows', () => {
    expect.assertions(1);

    expect(Object.values(measuredAt({}))).toEqual([
      { kind: 'wind', name: 'Vento', title: '12 km/h', text: 'vento da nord-ovest', from: 315 },
      { kind: 'falls', name: 'Pioggia', title: '10%', text: 'resta asciutto', share: 10 },
      { kind: 'humidity', name: 'Umidità', title: '70%', text: 'aria umida', share: 70 },
      { kind: 'rays', name: 'Raggi del sole', title: 'UV 1', text: 'raggi bassi', index: 1 },
      // The sun is up for 8 hours and 50 minutes: at half past ten it has done 2 hours and 40 of them.
      { kind: 'sun', name: 'Sole', title: '8 ore e 50', text: 'di luce', way: expect.closeTo(160 / 530, 5) as number },
      { kind: 'moon', name: 'Luna', title: 'Calante', text: 'piena tra 25 giorni' },
    ]);
  });

  it.each([
    ['still', { wind: 0 }, '0 km/h', 'nemmeno un filo'],
    ['from nobody knows where', { windFrom: undefined }, '12 km/h', 'vento'],
  ])('Then a wind that is %s says so', (_case, change, title, text) => {
    expect.assertions(1);

    expect(measuredAt(change)['wind']).toMatchObject({ title, text });
  });

  it.each<[string, Partial<WeatherAnswer['hours'][number]>, string, string]>([
    ['rain', { condition: 'rain', chance: 85, rain: 1.2 }, 'Pioggia', '1,2 mm di pioggia'],
    ['rain that may come', { chance: 20 }, 'Pioggia', 'può piovere'],
    ['rain nobody knows how much of', { chance: 40, rain: undefined }, 'Pioggia', 'può piovere'],
    ['snow', { condition: 'snow', chance: 90, snow: 0.7 }, 'Neve', '0,7 cm di neve'],
    ['snow that may come', { condition: 'snow', chance: 60 }, 'Neve', 'può nevicare'],
  ])('Then of %s it says how much, or that it may', (_case, change, name, text) => {
    expect.assertions(1);

    expect(measuredAt(change)['falls']).toMatchObject({ name, title: `${change.chance ?? 0}%`, text });
  });

  it('Then what nobody knows is not there', () => {
    expect.assertions(2);
    const older = weatherOf(sampleReport());

    expect(Object.keys(measuredAt({ wind: undefined, chance: undefined, humidity: undefined, uv: undefined }))).toEqual(
      ['sun', 'moon'],
    );
    expect(measuresOf(older, atHourOf(10), ROME).map(({ kind }) => kind)).toEqual(['falls', 'sun', 'moon']);
  });

  it('Then past the hours of the forecast there are the sun and the moon, and past its days the moon', () => {
    expect.assertions(2);
    const weather = weatherOf(sampleReport());

    expect(measuresOf(weather, atHourOf(80), ROME).map(({ kind }) => kind)).toEqual(['sun', 'moon']);
    expect(measuresOf({ ...weather, days: [] }, atHourOf(80), ROME).map(({ kind }) => kind)).toEqual(['moon']);
  });

  it('Then before the sunrise and after the sunset the sun is not on its way', () => {
    expect.assertions(2);

    expect(measuredAt({}, 5)['sun']).toMatchObject({ title: '8 ore e 50', way: undefined });
    expect(measuredAt({}, 22)['sun']).toMatchObject({ way: undefined });
  });

  it('Then where the sun does not rise or set it says so', () => {
    expect.assertions(2);
    const weather = weatherOf(sampleReport());
    const sunOf = (sun: 'always' | 'never'): Measure | undefined =>
      measuresOf({ ...weather, days: weather.days.map(day => ({ ...day, sun })) }, atHourOf(12), ROME).find(
        ({ kind }) => kind === 'sun',
      );

    expect(sunOf('always')).toMatchObject({ title: 'Sempre giorno', way: expect.any(Number) as number });
    expect(sunOf('never')).toMatchObject({ title: 'Sempre notte', text: 'il sole non sorge', way: undefined });
  });

  // The almanacs have a full moon on 24 December at 2:28 in Rome, and the next one on 22 January at 13:17.
  it.each([
    ['full', '2026-12-24T01:28:00Z', 'Piena', 'la prossima tra 29 giorni'],
    ['full in the night', '2026-12-23T16:00:00Z', 'Piena', 'la prossima tra 30 giorni'],
    ['full the day after', '2027-01-21T11:00:00Z', 'Crescente', 'piena domani'],
    ['full in the afternoon', '2027-01-21T23:30:00Z', 'Crescente', 'piena oggi'],
  ])('Then a moon that is %s says so', (_case, moment, title, text) => {
    expect.assertions(1);

    expect(
      measuresOf(weatherOf(sampleReport()), Date.parse(moment), ROME)
        .filter(({ kind }) => kind === 'moon')
        .map(measure => [measure.title, measure.text.replaceAll('\u00a0', ' ')]),
    ).toEqual([[title, text]]);
  });
});
