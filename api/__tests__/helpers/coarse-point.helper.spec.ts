import { describe, expect, it } from 'vitest';
import { coarsePointOf, kilometresBetween, pointIdOf } from '@helpers';
import { HERE, TOWN } from '../mocks/place.mock.ts';

describe('Given the point a device is at', () => {
  it('Then only about where it is stays: less than a kilometre away', () => {
    expect.assertions(2);
    const exact = { latitude: 43.794_61, longitude: 11.204_99 };

    expect(coarsePointOf(exact)).toEqual({ latitude: 43.79, longitude: 11.2 });
    expect(kilometresBetween(exact, coarsePointOf(exact))).toBeLessThan(1);
  });

  it.each([
    ['in the south and the west', { latitude: -33.4489, longitude: -70.6693 }, { latitude: -33.45, longitude: -70.67 }],
    ['on a line of the grid', { latitude: 43.77, longitude: 11.25 }, { latitude: 43.77, longitude: 11.25 }],
  ])('Then a point %s is rounded to the nearest one', (_case, exact, coarse) => {
    expect.assertions(1);

    expect(coarsePointOf(exact)).toEqual(coarse);
  });

  it('Then it has a number below zero, always the same, which a point next to it has not', () => {
    expect.assertions(4);
    const { latitude, longitude } = HERE;

    expect(pointIdOf(HERE)).toBe(HERE.id);
    expect(pointIdOf({ latitude, longitude: 11.21 })).toBe(HERE.id - 1);
    expect(pointIdOf({ latitude: 43.8, longitude })).not.toBe(HERE.id);
    expect(pointIdOf(TOWN)).toBeLessThan(0);
  });

  it('Then the numbers of the whole map fit in a column of the database, the ends of two rows apart', () => {
    expect.assertions(3);

    expect(pointIdOf({ latitude: -90, longitude: -180 })).toBe(-1);
    expect(pointIdOf({ latitude: 90, longitude: 180 })).toBeGreaterThan(-(2 ** 31));
    expect(pointIdOf({ latitude: 0, longitude: 180 })).not.toBe(pointIdOf({ latitude: 0.01, longitude: -180 }));
  });
});
