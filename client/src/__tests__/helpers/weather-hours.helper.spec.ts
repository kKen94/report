import { describe, expect, it } from 'vitest';
import type { HourRow, WeatherHour } from '@models';
import { hourRowsOf, nextHourRowsOf, weatherHourAt, weatherHoursOn } from '../../app/helpers/weather-hours.helper';
import { MEASURES } from '../mocks/measures.mock';
import { ROME } from '../mocks/place.mock';
import { atHourOf, sampleReport, sampleWeather, windyWeather } from '../support/sample-report';
import { measuredDay, weatherOf } from '../support/sample-weather';

describe('Given the hours of the weather', () => {
  const weather = weatherOf(sampleReport());

  it.each([
    ['as it begins', 10, 10],
    ['half way', 10.5, 10],
    ['as the one after begins', 11, 11],
    ['in the last minute of all', 71 + 59 / 60, 71],
  ])('Then a moment is in the hour that has begun: %s', (_case, hour, begun) => {
    expect.assertions(1);

    expect(weatherHourAt(weather, atHourOf(hour))?.from).toBe(atHourOf(begun));
  });

  it('Then a moment the forecast does not reach is in none, and so is one without a forecast', () => {
    expect.assertions(3);

    expect(weatherHourAt(weather, atHourOf(-0.5))).toBeUndefined();
    expect(weatherHourAt(weather, atHourOf(72))).toBeUndefined();
    expect(weatherHourAt(undefined, atHourOf(10))).toBeUndefined();
  });

  it('Then a day has the ones from its midnight to the next, also when nobody knows the day after', () => {
    expect.assertions(3);
    const [today, tomorrow, , unreached] = weather.days;
    if (!today || !tomorrow || !unreached) throw new Error('The sample has fewer days.');
    const hoursOf = (from: number): number[] => Array.from({ length: 24 }, (_, hour) => atHourOf(from + hour));

    expect(weatherHoursOn(weather, tomorrow).map(({ from }) => from)).toEqual(hoursOf(24));
    expect(weatherHoursOn({ ...weather, days: [today] }, today).map(({ from }) => from)).toEqual(hoursOf(0));
    expect(weatherHoursOn(weather, unreached)).toEqual([]);
  });

  it.each([
    ['an hour less', '2027-03-27T23:00:00Z', '2027-03-28T22:00:00Z', 23],
    ['an hour more', '2027-10-30T22:00:00Z', '2027-10-31T23:00:00Z', 25],
  ])('Then a day that lasts %s has as many', (_case, midnight, next, count) => {
    expect.assertions(1);
    const [sample] = weather.days;
    if (!sample) throw new Error('The sample has no days.');
    const days = [midnight, next].map((from, index) => ({ ...sample, day: `day ${index}`, from: Date.parse(from) }));
    const hours = weather.hours.map((hour, index) => ({ ...hour, from: Date.parse(midnight) + index * 3_600_000 }));

    expect(days[0] && weatherHoursOn({ ...weather, days, hours }, days[0])).toHaveLength(count);
  });
});

describe('Given the list of the hours', () => {
  it('Then it is a day of them from the one it is, with the drawing of the night while the sun is down', () => {
    expect.assertions(2);
    const weather = weatherOf(sampleReport({ weather: sampleWeather(['clear', 72]) }));

    const rows = nextHourRowsOf(weather, atHourOf(10.5), ROME);

    expect(rows.map(({ label }) => label).join(' ')).toBe(
      'Ora 11 12 13 14 15 16 17 18 19 20 21 22 23 0 1 2 3 4 5 6 7 8 9',
    );
    // It sets at 16:40 and rises at 7:50: an hour is of the night when it is for the most part.
    expect(rows.map(({ icon }) => icon)).toEqual([
      ...Array.from({ length: 7 }, () => 'sun'),
      ...Array.from({ length: 15 }, () => 'moon'),
      ...Array.from({ length: 2 }, () => 'sun'),
    ]);
  });

  it('Then it is shorter where the forecast ends before', () => {
    expect.assertions(1);

    expect(nextHourRowsOf(weatherOf(sampleReport()), atHourOf(60.5), ROME)).toHaveLength(12);
  });

  it('Then each hour says its weather, how likely it is that something falls, how much, and the wind', () => {
    expect.assertions(1);
    const weather = weatherOf(sampleReport());
    const hours = measuredDay(() => ({ condition: 'rain', chance: 85, rain: 2 })).slice(12, 13);

    expect(hourRowsOf(weather, hours, atHourOf(10), ROME)).toEqual<HourRow[]>([
      {
        from: atHourOf(12),
        label: '12',
        icon: 'rain',
        word: 'pioggia',
        temperature: '6°',
        curve: { start: 50, bend: 50, end: 50, middle: 50 },
        chance: '85%',
        wet: 50,
        // It comes from the north-west, and goes the other way.
        wind: { speed: MEASURES.wind, turn: 135, name: 'da nord-ovest' },
        gusts: undefined,
      },
    ]);
  });

  it('Then as an hour begins it is the one now, and the one before is not any more', () => {
    expect.assertions(1);

    const rows = hourRowsOf(weatherOf(sampleReport()), measuredDay().slice(10, 12), atHourOf(11), ROME);

    expect(rows.map(({ label }) => label)).toEqual(['10', 'Ora']);
  });

  it('Then of one kept by an older release it says what it has', () => {
    expect.assertions(1);
    const weather = weatherOf(sampleReport());

    expect(hourRowsOf(weather, weather.hours.slice(12, 13), atHourOf(12.5), ROME)[0]).toMatchObject({
      label: 'Ora',
      chance: undefined,
      wet: undefined,
      wind: undefined,
      gusts: undefined,
    });
  });

  it('Then a chance next to nothing is not said, and a few drops have a bar that can be seen', () => {
    expect.assertions(2);
    const weather = weatherOf(sampleReport());
    const chances = [undefined, 0, 19, 20, 85];
    const falls = [undefined, 0, 0.1, 2, 10];
    const hours = measuredDay(hour => ({ chance: chances[hour], rain: falls[hour] })).slice(0, 5);

    const rows = hourRowsOf(weather, hours, atHourOf(10), ROME);

    expect(rows.map(({ chance }) => chance)).toEqual([undefined, undefined, undefined, '20%', '85%']);
    expect(rows.map(({ wet }) => wet)).toEqual([undefined, undefined, 14, 50, 100]);
  });

  it('Then a wind nobody knows the direction of has no arrow', () => {
    expect.assertions(1);
    const hours = measuredDay(() => ({ windFrom: undefined })).slice(0, 1);

    expect(hourRowsOf(weatherOf(sampleReport()), hours, atHourOf(10), ROME)[0]?.wind).toEqual({
      speed: MEASURES.wind,
      turn: undefined,
      name: '',
    });
  });

  it('Then the gusts are said while the wind is strong, and not in the other hours', () => {
    expect.assertions(1);
    const weather = weatherOf(sampleReport({ weather: windyWeather(12, 14) }));

    expect(hourRowsOf(weather, weather.hours.slice(11, 15), atHourOf(10), ROME).map(({ gusts }) => gusts)).toEqual([
      undefined,
      72,
      72,
      undefined,
    ]);
  });

  it('Then an hour is of the day, or of the night, when it is for most of it', () => {
    expect.assertions(1);
    const weather = weatherOf(sampleReport({ weather: sampleWeather(['clear', 72]) }));
    const sun = { rise: atHourOf(7 + 25 / 60), set: atHourOf(16 + 25 / 60), twilight: 30 * 60_000 };
    const hours = weather.hours.filter(({ from }) => from === atHourOf(7) || from === atHourOf(16));

    const rows = hourRowsOf({ ...weather, days: weather.days.map(day => ({ ...day, sun })) }, hours, atHourOf(4), ROME);

    expect(rows.map(({ label, icon }) => `${label} ${icon}`)).toEqual(['7 sun', '16 moon']);
  });

  it.each([
    ['always', 'sun'],
    ['never', 'moon'],
  ] as const)('Then where the sun is %s up every hour has the %s', (sun, icon) => {
    expect.assertions(1);
    const weather = weatherOf(sampleReport({ weather: sampleWeather(['clear', 72]) }));
    const days = weather.days.map(day => ({ ...day, sun }));

    expect(new Set(nextHourRowsOf({ ...weather, days }, atHourOf(4), ROME).map(row => row.icon))).toEqual(
      new Set([icon]),
    );
  });

  it('Then an hour of a day nobody knows is one by day', () => {
    expect.assertions(1);
    const weather = weatherOf(sampleReport({ weather: sampleWeather(['clear', 72]) }));

    expect(nextHourRowsOf({ ...weather, days: [] }, atHourOf(4), ROME)[0]?.icon).toBe('sun');
  });
});

describe('Given the line of the temperatures', () => {
  /**
   * @param temperatures - the temperatures of some hours, one after the other.
   * @returns the pieces of their line.
   */
  const curvesOf = (temperatures: readonly (number | undefined)[]): HourRow['curve'][] => {
    const hours = measuredDay().slice(0, temperatures.length);
    const changed = hours.map((hour, index): WeatherHour => ({ ...hour, temperature: temperatures[index] }));
    return hourRowsOf(weatherOf(sampleReport()), changed, atHourOf(10), ROME).map(({ curve }) => curve);
  };

  it('Then it goes from the hottest at the top to the coldest at the bottom, and each piece ends where the next begins', () => {
    expect.assertions(1);

    expect(curvesOf([0, 10, 0])).toEqual([
      { start: 100, bend: 100, end: 50, middle: 87.5 },
      { start: 50, bend: 0, end: 50, middle: 25 },
      { start: 50, bend: 100, end: 100, middle: 87.5 },
    ]);
  });

  it('Then a couple of degrees do not take all of its height, and stay in the middle', () => {
    expect.assertions(1);

    // Two degrees of the six it takes: a third of its height.
    expect(curvesOf([5, 7]).map(piece => piece && Math.round(piece.bend))).toEqual([67, 33]);
  });

  it('Then an hour whose temperature nobody knows has no piece, and the ones beside it end by themselves', () => {
    expect.assertions(2);

    expect(curvesOf([4, undefined, 10])).toEqual([
      { start: 100, bend: 100, end: 100, middle: 100 },
      undefined,
      { start: 0, bend: 0, end: 0, middle: 0 },
    ]);
    expect(curvesOf([undefined, undefined])).toEqual([undefined, undefined]);
  });
});
