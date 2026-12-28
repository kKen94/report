import { describe, expect, it } from 'vitest';
import { CONSTANTS } from '@constants';
import type { Condition, Weather } from '@models';
import { skyAt, weatherDayAt } from '../../app/helpers/sky.helper';
import { atHourOf, sampleReport, sampleWeather } from '../support/sample-report';

/**
 * @param condition - what the sky does, all the time.
 * @returns the weather, as the pages read it.
 */
function weatherOf(condition: Condition): Weather | undefined {
  return sampleReport({ weather: sampleWeather([condition, 72]) }).weather;
}

/**
 * @param sun - what the sun does on that Monday, near the poles.
 * @returns the weather of a clear sky there.
 */
function polarWeather(sun: 'always' | 'never'): Weather | undefined {
  const weather = weatherOf('clear');
  return weather && { ...weather, days: weather.days.map(day => ({ ...day, sun })) };
}

/** @returns a clear sky in a summer far north: the sun rises at 2:30 and sets at 0:30, and it is dark for an hour. */
function summerWeather(): Weather | undefined {
  const weather = weatherOf('clear');
  const days = weather?.days.map((day, index) => ({
    ...day,
    sun: { rise: atHourOf(24 * index + 2.5), set: atHourOf(24 * index + 24.5), twilight: 30 * 60_000 },
  }));
  return weather && days && { ...weather, days };
}

describe('Given the sky of a moment', () => {
  // The sun rises at 7:50 and sets at 16:40, and there the twilight lasts 33 minutes.
  it.each([
    [7.25, 'night'],
    [7.35, 'dawn'],
    [8.5, 'dawn'],
    [8.6, 'day'],
    [15.9, 'day'],
    [16.1, 'dusk'],
    [17.15, 'dusk'],
    [17.25, 'night'],
    [23, 'night'],
  ])('Then at hour %f of a clear day the light is that of %s, and so are its colours', (hour, light) => {
    expect.assertions(3);

    const sky = skyAt(weatherOf('clear'), atHourOf(hour));

    expect(sky.light).toBe(light);
    expect(sky.night).toBe(light === 'night');
    expect(sky.hue).toBe({ dawn: 12, day: 250, dusk: 48, night: 268 }[light]);
  });

  it.each<[Condition, number]>([
    ['partly', 48],
    ['shower', 48],
    ['cloud', 276],
    ['rain', 276],
    ['fog', 276],
  ])('Then a sunset has its orange only where the sun gets through: %s has the hue %i', (condition, hue) => {
    expect.assertions(2);

    const sky = skyAt(weatherOf(condition), atHourOf(16.5));

    expect(sky.hue).toBe(hue);
    expect(sky.chroma).toBe(CONSTANTS.SKY.CHROMA[condition]);
  });

  it.each([
    ['the sun rises', 7 + 50 / 60, 0],
    ['it is noon', 12.25, 0.5],
    ['the sun sets', 16 + 40 / 60, 1],
    ['it has just set', 17, 1],
    ['the night is young', 18, 0.088],
    ['the night is ending', 7, 0.945],
  ])('Then when %s the sun, or the moon, is where it should be on its way', (_case, hour, way) => {
    expect.assertions(1);

    expect(skyAt(weatherOf('clear'), atHourOf(hour)).way).toBeCloseTo(way, 2);
  });

  it.each([
    ['always', 'day', 12, 0.5],
    ['never', 'night', 6, 0.25],
  ] as const)('Then where the sun is %s up the light is that of %s, all day', (sun, light, hour, way) => {
    expect.assertions(1);

    expect(skyAt(polarWeather(sun), atHourOf(hour))).toMatchObject({ light, way });
  });

  it.each([
    ['the sun is still up', 24.25, 'dusk', 0.99],
    ['it has just set', 24.75, 'dusk', 1],
    ['the evening is over', 25.5, 'night', 0.5],
    ['the next one is about to rise', 26.25, 'dawn', 0],
  ])('Then after a midnight of a summer far north, when %s, the light goes on from the day before', (...expected) => {
    expect.assertions(2);
    const [, hour, light, way] = expected;

    const sky = skyAt(summerWeather(), atHourOf(hour));

    expect(sky.light).toBe(light);
    expect(sky.way).toBeCloseTo(way, 2);
  });

  it('Then an hour the forecast does not reach has the weather of its day', () => {
    expect.assertions(2);
    const weather = weatherOf('rain');

    expect(skyAt(weather, atHourOf(24 * 4 + 12)).condition).toBe('cloud');
    expect(weather?.hours.some(({ from }) => from >= atHourOf(72))).toBe(false);
  });

  it('Then a moment nobody knows has an empty sky, by day', () => {
    expect.assertions(3);
    const nobodyKnows = { condition: undefined, light: 'day', way: 0.5, hue: 250, chroma: 1, night: false };

    expect(skyAt(undefined, atHourOf(12))).toEqual(nobodyKnows);
    expect(skyAt(weatherOf('rain'), atHourOf(24 * 9))).toEqual(nobodyKnows);
    expect(weatherDayAt(weatherOf('rain'), atHourOf(-1))).toBeUndefined();
  });
});
