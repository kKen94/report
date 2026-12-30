import { describe, expect, it } from 'vitest';
import { CONSTANTS } from '@constants';
import { weatherMomentOf, weatherPageOf } from '@helpers';
import { MEASURES } from '../mocks/measures.mock';
import { TOKYO } from '../mocks/place.mock';
import { atHourOf, isoAt, sampleReport, sampleWeather } from '../support/sample-report';
import { withHours } from '../support/sample-weather';

describe('Given the page of the weather', () => {
  it('Then it has the line of the day, a day of hours, the days after and where all of it comes from', () => {
    expect.assertions(3);
    const weather = { ...withHours(sampleWeather(), () => MEASURES), stations: 12 };

    const page = weatherPageOf(sampleReport({ weather }), atHourOf(10));

    expect(page).toMatchObject({
      title: ['Borgo'],
      line: { isTomorrow: false },
      legend: 'Vento in km/h',
      stations: 12,
    });
    expect(page.updated?.replaceAll('\u00a0', ' ')).toBe('Aggiornato alle 9:45');
    expect([page.hours.length, page.days.length]).toEqual([24, 6]);
  });

  it.each([
    ['no wind, as in one kept by an older release', sampleWeather(), undefined],
    [
      'a strong wind',
      withHours({ ...sampleWeather(), winds: [{ from: isoAt(14), to: isoAt(18) }] }, () => MEASURES),
      'Vento in km/h, in grassetto le raffiche più forti',
    ],
    [
      'a strong wind that has dropped',
      withHours({ ...sampleWeather(), winds: [{ from: isoAt(2), to: isoAt(9) }] }, () => MEASURES),
      'Vento in km/h',
    ],
  ])('Then with %s in its hours, their numbers have this legend: %s', (_case, weather, legend) => {
    expect.assertions(1);

    expect(weatherPageOf(sampleReport({ weather }), atHourOf(10)).legend).toBe(legend);
  });

  it('Then its hours are the ones of the place', () => {
    expect.assertions(1);

    // Ten in the morning in Rome is six in the afternoon there.
    expect(
      weatherPageOf(sampleReport({ place: TOKYO }), atHourOf(10))
        .hours.slice(0, 3)
        .map(({ label }) => label),
    ).toEqual(['Ora', '19', '20']);
  });

  it('Then without a place and a forecast it is empty', () => {
    expect.assertions(1);

    expect(weatherPageOf(sampleReport({ place: undefined, weather: undefined }), atHourOf(10))).toEqual({
      title: [],
      line: undefined,
      hours: [],
      legend: undefined,
      days: [],
      updated: undefined,
      stations: undefined,
    });
  });
});

describe('Given a moment of the page of the weather', () => {
  const report = sampleReport({
    weather: withHours(sampleWeather(['cloud', 14], ['rain', 4], ['cloud', 1]), hour => ({
      ...MEASURES,
      temperature: hour === 14 ? 8 : 6,
    })),
  });

  it('Then it says the sky, the temperature, how it feels and what the weather measures', () => {
    expect.assertions(2);

    const moment = weatherMomentOf(report, atHourOf(10), undefined);

    expect(moment).toMatchObject({
      sky: { condition: 'cloud' },
      degrees: '6°',
      highLow: { high: '7°', low: '−2°' },
      words: { lead: 'Nuvole,', rest: 'percepiti 3°.' },
      reading: 'Adesso',
      spoken: 'Adesso 6°, nuvole',
    });
    expect(moment.measures.map(({ kind }) => kind)).toEqual(['wind', 'falls', 'humidity', 'rays', 'sun', 'moon']);
  });

  it('Then so it does of the hour the person looks at', () => {
    expect.assertions(2);

    const moment = weatherMomentOf(report, atHourOf(10), atHourOf(14.5));

    expect(moment).toMatchObject({ sky: { condition: 'rain' }, degrees: '8°', words: { lead: 'Pioggia,' } });
    expect([moment.reading, moment.spoken].map(text => text.replaceAll('\u00a0', ' '))).toEqual([
      'Alle 14:30',
      '8°, pioggia alle 14:30',
    ]);
  });

  it.each([
    ['now, after the sunset', undefined, { high: '7°', low: '−2°' }],
    ['an hour of tomorrow', 36, { high: '8°', low: '−1°' }],
  ])('Then of %s it says the highest and the lowest temperature of its day', (_case, peek, expected) => {
    expect.assertions(1);

    const moment = weatherMomentOf(report, atHourOf(19), peek === undefined ? undefined : atHourOf(peek));

    expect(moment.highLow).toEqual(expected);
  });

  it('Then of an hour without all the measures it says what is known', () => {
    expect.assertions(1);
    const weather = withHours(sampleWeather(), () => ({ temperature: undefined }));

    expect(weatherMomentOf(sampleReport({ weather }), atHourOf(10), undefined)).toMatchObject({
      degrees: undefined,
      words: { lead: 'Nuvole.', rest: '' },
    });
  });

  it.each([
    ['without a forecast', sampleReport({ weather: undefined }), 10, [], undefined],
    ['past its hours', report, 80, ['sun', 'moon'], { high: '10°', low: '1°' }],
  ])('Then %s it says that it does not know', (_case, unknown, hour, kinds, highLow) => {
    expect.assertions(2);

    const moment = weatherMomentOf(unknown, atHourOf(hour), undefined);

    expect(moment).toMatchObject({ degrees: undefined, highLow, words: CONSTANTS.NO_HEADLINE });
    expect(moment.measures.map(({ kind }) => kind)).toEqual(kinds);
  });
});
