import { describe, expect, it } from 'vitest';
import { moonAgeAt, moonShadeOf } from '@helpers';

describe('Given the moon', () => {
  // The moments of the almanacs, in universal time.
  it.each([
    ['new', '2026-12-09T00:52:00Z', 0],
    ['at its first quarter', '2026-12-17T05:43:00Z', 90],
    ['full', '2026-12-24T01:28:00Z', 180],
    ['at its last quarter', '2026-12-30T18:59:00Z', 270],
  ])('Then it is %s when the almanacs say so', (_phase, moment, degrees) => {
    expect.assertions(1);

    const off = ((moonAgeAt(Date.parse(moment)) - degrees + 540) % 360) - 180;

    expect(Math.abs(off)).toBeLessThan(1);
  });

  it('Then the angle is one of a circle, before the year 2000 too', () => {
    expect.assertions(2);
    const age = moonAgeAt(Date.parse('1999-01-01T00:00:00Z'));

    expect(age).toBeGreaterThanOrEqual(0);
    expect(age).toBeLessThan(360);
  });

  it.each([
    ['a new one is all in the shade', 0, false, /^M0-29\.6A29\.6 29\.6 0 0 0 0 29\.6A29\.6 29\.6 0 0 0 0-29\.6z$/],
    ['a first quarter has half of it', 90, false, /A0\.0 29\.6 0 0 1 0-29\.6z$/],
    ['a full one has none', 180, true, /A29\.6 29\.6 0 0 1 0-29\.6z$/],
    ['a last quarter has the other half', 270, true, /A0\.0 29\.6 0 0 1 0-29\.6z$/],
    ['a thin waning one is almost all in it', 330, true, /A25\.6 29\.6 0 0 0 0-29\.6z$/],
  ])('Then %s', (_case, age, isWaning, path) => {
    expect.assertions(2);

    const shade = moonShadeOf(age);

    expect(shade.isWaning).toBe(isWaning);
    expect(shade.path).toMatch(path);
  });
});
