import { describe, expect, it } from 'vitest';
import { CONSTANTS } from '@constants';
import { startOfDay, weatherOf } from '@helpers';
import type { ForecastHour, SavedForecast, Weather } from '@models';
import { ROME } from '../mocks/place.mock.ts';
import { MEASURES, NO_MEASURES } from '../mocks/weather.mock.ts';
import { at, sampleForecast } from '../support/sample-weather.ts';

/**
 * @param forecast - a forecast.
 * @param now - when the report is written; nine in the morning of the first day, unless said.
 * @returns the weather it becomes, which the spec knows to be there.
 */
function read(forecast: SavedForecast['forecast'], now = at(9)): Weather {
  const weather = weatherOf({ readAt: at(8), forecast }, ROME, now);
  if (weather === null) throw new Error('The forecast covers today, and yet there is no weather');
  return weather;
}

/**
 * @param from - the first hour to change, from the first midnight.
 * @param to - the one after the last.
 * @param hour - what they have.
 * @returns a change for `sampleForecast`.
 */
function between(from: number, to: number, hour: Partial<ForecastHour>): (index: number) => Partial<ForecastHour> {
  return index => (index >= from && index < to ? hour : {});
}

describe('Given a forecast', () => {
  describe('When it is turned into the weather', () => {
    it('Then it has all its hours and its days, from the midnight of today, rounded as people say them', () => {
      expect.assertions(6);

      const { readAt, hours, days, headlines } = read(sampleForecast());

      expect(readAt).toEqual(at(8));
      expect(hours).toHaveLength(168);
      expect(hours[0]).toEqual({ from: at(0), condition: 'clear', ...MEASURES });
      expect(days.map(({ day, low, high }) => ({ day, low, high })).slice(0, 2)).toEqual([
        { day: '2027-01-04', low: 2, high: 9 },
        { day: '2027-01-05', low: 2, high: 9 },
      ]);
      expect(headlines.at(0)).toEqual({ from: at(0), lead: 'Cielo pulito stanotte.', rest: 'Oggi c’è il sole.' });
      // The sentences are of three days: the sunset of the third is the last thing that changes them.
      expect(headlines.at(-1)?.from).toEqual(at(48 + 16.75));
    });

    it('Then a temperature just below zero is a zero, and not a negative one', () => {
      expect.assertions(1);

      expect(Object.is(read(sampleForecast(() => ({ temperature: -0.4 }))).hours[1]?.temperature, 0)).toBe(true);
    });

    it('Then what nobody knows stays unknown, and is never a zero', () => {
      expect.assertions(3);

      const { hours, days } = read(
        sampleForecast(
          () => ({ ...NO_MEASURES, clouds: null, code: null }),
          () => ({ low: null, high: null }),
        ),
      );

      expect(hours[20]).toEqual({ from: at(20), condition: 'cloud', ...NO_MEASURES });
      expect(days[0]).toMatchObject({ low: null, high: null });
      expect(hours.at(-1)?.chance).toBeNull();
    });
  });

  describe('When an older release has saved it', () => {
    it('Then what that one did not ask for is unknown, and the wind is never strong', () => {
      expect.assertions(3);

      const { hours, ...rest } = sampleForecast();
      const { hours: before, winds } = read({
        ...rest,
        hours: hours.map(({ at: moment, code, clouds, temperature, chance }) => ({
          at: moment,
          code,
          clouds,
          temperature,
          chance,
        })),
      });

      expect(before[8]).toEqual({ from: at(8), condition: 'clear', ...NO_MEASURES, temperature: 8, chance: 0 });
      // The reading of the moment is a new one.
      expect(before[9]).toMatchObject({ feels: 2, humidity: 81, wind: 9, windFrom: 305 });
      expect(winds).toEqual([]);
    });
  });

  describe('When the clocks change in its days', () => {
    // Open-Meteo counts the days 24 hours long, all with the clock of the moment it is asked.
    it.each([
      ['spring', '2027-03-27T22:00:00Z', '2027-03-28T08:00:00Z', ['2027-03-28', '2027-03-29', '2027-03-30']],
      [
        'autumn',
        '2027-10-28T22:00:00Z',
        '2027-10-29T08:00:00Z',
        ['2027-10-29', '2027-10-30', '2027-10-31', '2027-11-01'],
      ],
    ])(
      'Then in %s each day has its own name, and the one that is passing has its sentence',
      (_case, from, now, names) => {
        expect.assertions(3);

        const first = Date.parse(from) / CONSTANTS.SECOND_MS;
        const forecast = sampleForecast(
          index => ({ at: first + index * 3_600 }),
          index => ({ at: first + index * 86_400 }),
        );
        const { days, headlines } = read(forecast, new Date(now));

        expect(days.map(({ day }) => day).slice(0, names.length)).toEqual(names);
        expect(days[0]?.from).toEqual(startOfDay(names[0] ?? '', ROME));
        expect(headlines.findLast(({ from: since }) => since <= new Date(now))).toBeDefined();
      },
    );
  });

  describe('When the phone has had no network for two days', () => {
    it('Then the third day still has its own sentences, and its evening knows the night after', () => {
      expect.assertions(1);

      const forecast = sampleForecast(between(57, 67, { code: 63, clouds: 100, chance: 90 }));
      const { headlines } = read(forecast, at(22));
      const saidAt = (when: number): string => {
        const said = headlines.findLast(({ from }) => from <= at(when));
        return `${said?.lead ?? ''} ${said?.rest ?? ''}`;
      };

      expect([45.5, 55, 59, 70].map(saidAt)).toEqual([
        'Cielo pulito stanotte. Domani piove.',
        'Esci prima delle 8, poi piove.',
        'Piove fino alle 18. Prendi l’ombrello.',
        'Cielo pulito stanotte. Domani torna il sole.',
      ]);
    });
  });

  describe('When it was read yesterday, or long ago', () => {
    it('Then the days gone by are left out', () => {
      expect.assertions(2);

      const { hours, days } = read(sampleForecast(), at(24 + 9));

      expect(hours[0]?.from).toEqual(at(24));
      expect(days[0]?.day).toBe('2027-01-05');
    });

    it('Then one that says nothing of today is no weather', () => {
      expect.assertions(1);

      expect(weatherOf({ readAt: at(8), forecast: sampleForecast() }, ROME, at(8 * 24))).toBeNull();
    });
  });

  describe('When the wind is strong', () => {
    /**
     * @param gusts - the strongest gust of each hour from the noon on, in km/h.
     * @returns the winds of that weather: the hours from the first midnight they begin and end at.
     */
    const windsWith = (gusts: readonly number[]): [number, number][] =>
      // The moment 13:00 has the strongest gust from 12:00 to 13:00.
      read(sampleForecast(index => ({ gusts: gusts[index - 13] ?? 10 }))).winds.map(({ from, to }) => [
        (from - at(0).getTime()) / CONSTANTS.HOUR_MS,
        (to - at(0).getTime()) / CONSTANTS.HOUR_MS,
      ]);

    it.each<[string, number[], [number, number][]]>([
      ['a gust just under it', [61.4], []],
      ['a strong hour', [61.6], [[12, 13]]],
      ['weaker hours in the middle, that do not let it drop', [30, 65, 50, 50, 65, 50], [[13, 17]]],
      ['more than three days of it', Array.from({ length: 80 }, () => 65), [[12, 92]]],
      [
        'an hour in which it drops',
        [65, 49, 65],
        [
          [12, 13],
          [14, 15],
        ],
      ],
    ])('Then with %s it says from when to when', (_case, gusts, expected) => {
      expect.assertions(1);

      expect(windsWith(gusts)).toEqual(expected);
    });
  });

  describe('When something falls', () => {
    it('Then it is in the hour before the moment that counts it', () => {
      expect.assertions(1);

      // The code of the moment 15:00 is of what fell from 14:00 to 15:00.
      const { hours } = read(sampleForecast(between(15, 17, { code: 63, clouds: 100, chance: 80 })));

      expect(hours.slice(13, 17).map(({ condition, chance }) => [condition, chance])).toEqual([
        ['clear', 0],
        ['rain', 80],
        ['rain', 80],
        // The moment 16:00 has a code of rain, which is of the hour before: of its own hour it says the clouds.
        ['cloud', 0],
      ]);
    });

    it('Then how much, and how strong the sun was, is of the hour before too, and the rest is as the hour begins', () => {
      expect.assertions(1);

      const forecast = sampleForecast(between(15, 16, { rain: 1.26, snow: 0.21, uv: 2.6, wind: 12.6, humidity: 93 }));

      expect(read(forecast).hours.slice(14, 16)).toMatchObject([
        { rain: 1.3, snow: 0.2, uv: 3, wind: 5, humidity: 70 },
        { rain: 0, snow: 0, uv: 1, wind: 13, humidity: 93 },
      ]);
    });

    it.each([
      [51, 100, 60, 'drizzle'],
      [51, 60, 60, 'shower'],
      [61, 30, 60, 'shower'],
      [80, null, 60, 'shower'],
      [61, 100, 10, 'cloud'],
      [61, 10, 10, 'clear'],
      [61, 100, null, 'drizzle'],
      [63, 60, 10, 'rain'],
      [73, 100, 60, 'snow'],
      [95, 100, 60, 'storm'],
    ])('Then with the code %i, clouds %s and a chance of %s it is «%s»', (code, clouds, chance, expected) => {
      expect.assertions(1);

      const { hours } = read(sampleForecast(between(15, 16, { code, clouds, chance })));

      expect(hours[14]?.condition).toBe(expected);
    });

    it('Then a light rain under clouds nobody knows of is a grey one', () => {
      expect.assertions(1);

      const { hours } = read(sampleForecast(between(14, 16, { code: 61, clouds: null, chance: 60 })));

      expect(hours[14]?.condition).toBe('drizzle');
    });

    it('Then the last hour of the forecast, after which nothing is known, says its clouds', () => {
      expect.assertions(1);

      const forecast = sampleForecast(() => ({ clouds: 50, code: 2 }));
      const { hours } = read({ ...forecast, hours: forecast.hours.slice(0, 24) });

      expect(hours.at(-1)).toMatchObject({ from: at(23), condition: 'partly', chance: null });
    });
  });

  describe('When nothing falls', () => {
    it.each([
      [0, 0, 'clear'],
      [1, 40, 'clear'],
      [2, 90, 'partly'],
      [3, 100, 'cloud'],
      [45, 100, 'fog'],
      [48, 20, 'fog'],
      [null, 25, 'clear'],
      [null, 26, 'partly'],
      [null, 85, 'partly'],
      [null, 86, 'cloud'],
    ])('Then with the code %s and clouds %i it is «%s»', (code, clouds, expected) => {
      expect.assertions(1);

      expect(read(sampleForecast(() => ({ code, clouds }))).hours[20]?.condition).toBe(expected);
    });
  });

  describe('When there is the reading of the moment', () => {
    it('Then its hour says how it is outside, and the others how they will be', () => {
      expect.assertions(1);

      const forecast = {
        ...sampleForecast(),
        current: {
          at: at(9.25).getTime() / 1_000,
          code: 65,
          clouds: 100,
          temperature: 3.2,
          feels: -0.6,
          humidity: 96,
          wind: 22.5,
          windFrom: 15,
        },
      };

      expect(read(forecast).hours.slice(8, 11)).toMatchObject([
        { condition: 'clear', temperature: 8, feels: 6, humidity: 70, wind: 5, windFrom: 270 },
        { condition: 'rain', temperature: 3, feels: -1, humidity: 96, wind: 23, windFrom: 15 },
        { condition: 'clear', temperature: 8, feels: 6, humidity: 70, wind: 5, windFrom: 270 },
      ]);
    });

    it.each([
      ['hotter', 10.6, { low: 2, high: 11 }],
      ['colder', -3.2, { low: -3, high: 9 }],
    ])(
      'Then a moment %s than the forecast is among the temperatures of its day, and of no other one',
      (_case, temperature, expected) => {
        expect.assertions(1);
        const forecast = sampleForecast();

        const { days } = read({ ...forecast, current: { ...forecast.current, temperature } });

        expect(days.slice(0, 2)).toMatchObject([expected, { low: 2, high: 9 }]);
      },
    );

    it('Then a reading with nothing in it changes nothing', () => {
      expect.assertions(1);

      const forecast = {
        ...sampleForecast(),
        current: { at: at(9.25).getTime() / 1_000, code: null, clouds: null, temperature: null },
      };

      expect(read(forecast).hours[9]).toEqual({ from: at(9), condition: 'clear', ...MEASURES });
    });
  });

  describe('When the stations around have said how far off it is', () => {
    it('Then its temperatures are put right, and it says how many they were', () => {
      expect.assertions(3);
      const correction = { at: at(9).getTime() / CONSTANTS.SECOND_MS, degrees: 3, stations: 7 };

      const { stations, hours, days } = read({ ...sampleForecast(), correction });

      expect(stations).toBe(7);
      // The reading of nine, 4.6, and then the forecast of 8.4: a little less than three degrees more, and then one.
      expect([9, 10, 15].map(hour => hours[hour]?.temperature)).toEqual([7, 11, 10]);
      expect(days[0]?.high).toBe(12);
    });

    it('Then without them it is as it was forecast', () => {
      expect.assertions(2);

      const { stations, hours } = read(sampleForecast());

      expect(stations).toBeNull();
      expect([9, 10, 15].map(hour => hours[hour]?.temperature)).toEqual([5, 8, 8]);
    });
  });

  describe('When a day gets its word', () => {
    // The code of a moment is of the hour before it: what falls from `from` on is in the codes from `from + 1` on.
    it.each<[string, number, number, Partial<ForecastHour>, string]>([
      ['a storm of an hour', 15, 16, { code: 95, clouds: 100, chance: 70 }, 'storm'],
      ['two hours of snow', 10, 12, { code: 73, clouds: 100, chance: 70 }, 'snow'],
      ['two hours of rain', 10, 12, { code: 63, clouds: 100, chance: 70 }, 'rain'],
      ['an hour of rain', 10, 11, { code: 63, clouds: 100, chance: 70 }, 'clear'],
      ['a rain of the night', 1, 5, { code: 63, clouds: 100, chance: 70 }, 'clear'],
      ['three light hours, the rest in the sun', 10, 13, { code: 51, clouds: 100, chance: 70 }, 'shower'],
      ['a light rain of the whole day', 7, 21, { code: 51, clouds: 100, chance: 70 }, 'drizzle'],
      ['a morning of fog', 6, 12, { code: 45, clouds: 100 }, 'fog'],
      ['a morning of clouds', 7, 14, { code: 3, clouds: 100 }, 'partly'],
      ['clouds from morning to evening', 7, 19, { code: 3, clouds: 100 }, 'cloud'],
      ['clouds all day', 0, 24, { code: 3, clouds: 100 }, 'cloud'],
    ])('Then %s makes it', (_case, from, to, hour, expected) => {
      expect.assertions(1);

      const falls = (hour.code ?? 0) >= 51;
      const forecast = sampleForecast(between(falls ? from + 1 : from, falls ? to + 1 : to, hour));

      expect(read({ ...forecast, current: { ...forecast.current, at: 0 } }).days[0]?.condition).toBe(expected);
    });

    it('Then a day whose hours nobody knows is grey', () => {
      expect.assertions(1);

      const forecast = sampleForecast();

      expect(read({ ...forecast, hours: forecast.hours.slice(0, 24) }).days[1]?.condition).toBe('cloud');
    });
  });

  describe('When it says how long the light lasts', () => {
    it.each([
      [32_400, 'sun'],
      [null, 'sun'],
      [0, 'never'],
      [86_400, 'always'],
    ])('Then %s seconds of it are «%s», and only a sun that rises has its hours', (daylight, expected) => {
      expect.assertions(2);

      const [day] = read(
        sampleForecast(
          () => ({}),
          () => ({ daylight }),
        ),
      ).days;

      expect(day?.daylight).toBe(expected);
      expect([day?.sunrise, day?.sunset]).toEqual(expected === 'sun' ? [at(7.75), at(16.75)] : [null, null]);
    });

    it.each([{ sunrise: null }, { sunset: null }])('Then without %o the sun is not shown', change => {
      expect.assertions(1);

      const [day] = read(
        sampleForecast(
          () => ({}),
          () => ({ ...change, daylight: null }),
        ),
      ).days;

      expect(day).toMatchObject({ daylight: 'never', sunrise: null, sunset: null });
    });
  });
});
