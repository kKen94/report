import { describe, expect, it } from 'vitest';
import { kilometresBetween } from '@helpers';
import { ISLAND, TOWN } from '../mocks/place.mock.ts';

describe('Given two points of the map', () => {
  it('Then a degree to the north is 111 kilometres, and one to the east as many as its parallel is long', () => {
    expect.assertions(3);

    expect(kilometresBetween(TOWN, { latitude: 44.8, longitude: 11.25 })).toBeCloseTo(111.2);
    expect(kilometresBetween(TOWN, { latitude: 43.8, longitude: 12.25 })).toBeCloseTo(80.26);
    expect(kilometresBetween(ISLAND, ISLAND)).toBe(0);
  });
});
