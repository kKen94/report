import { describe, expect, it } from 'vitest';
import type { SunHours } from '@models';
import { sunOf, sunOn, sunWayAt, twilightOn } from '../../app/helpers/sun.helper';
import { wallClockOf } from '../../app/helpers/wall-clock.helper';
import { MONDAY } from '../mocks/day.mock';
import { NORTH, SOUTH, TOWN } from '../mocks/place.mock';
import { LATE_SUNSET, SUN_DAYS, TWILIGHTS } from '../mocks/sun.mock';
import { atHourOf, sampleReport } from '../support/sample-report';

/**
 * @param sun - when the sun rises and sets.
 * @param expected - the two moments it should.
 * @returns the minutes the further of the two is from its own; not a number for a sun that does not rise or set.
 */
function minutesAway(sun: SunHours, expected: readonly string[]): number {
  if (typeof sun === 'string') return NaN;
  return Math.max(...[sun.rise, sun.set].map((at, index) => Math.abs(at - Date.parse(expected[index] ?? '')))) / 60_000;
}

describe('Given the sun of a place', () => {
  it.each(SUN_DAYS)(
    'Then on %s at %f, %f it rises and sets when Open-Meteo says, to three minutes',
    (day, latitude, longitude, timeZone, expected) => {
      expect.assertions(1);

      expect(minutesAway(sunOn(day, { ...TOWN, latitude, longitude, timeZone }), expected)).toBeLessThan(3);
    },
  );

  it.each(TWILIGHTS)(
    'Then on %s at %f, %f the twilight lasts as long as an observatory says, to two minutes',
    (day, latitude, longitude, timeZone, minutes) => {
      expect.assertions(1);

      const lasts = twilightOn(day, { ...TOWN, latitude, longitude, timeZone }) / 60_000;

      expect(Math.abs(lasts - minutes)).toBeLessThan(2);
    },
  );

  it('Then where it never gets dark the twilight takes half of the night', () => {
    expect.assertions(2);

    const { rise, set, twilight } = sunOn('2027-06-05', LATE_SUNSET) as { rise: number; set: number; twilight: number };

    expect(twilight).toBeGreaterThan(0);
    expect(set + twilight).toBeCloseTo(rise + 86_400_000 - twilight, -3);
  });

  it('Then near the poles there are days it does not rise, or does not set', () => {
    expect.assertions(5);

    expect(sunOn(MONDAY, NORTH)).toBe('never');
    // Just over the arctic circle it hardly stays up.
    expect(sunOn('2027-06-21', { ...NORTH, latitude: 68 })).toBe('always');
    expect(sunOn('2027-06-21', NORTH)).toBe('always');
    expect(sunOn(MONDAY, SOUTH)).toBe('always');
    expect(sunOn('2027-06-21', SOUTH)).toBe('never');
  });

  it('Then one that sets after midnight does it on the day after', () => {
    expect.assertions(1);

    const { rise, set } = sunOn('2027-06-05', LATE_SUNSET) as { rise: number; set: number };

    expect([rise, set].map(at => wallClockOf(at, LATE_SUNSET.timeZone).day)).toEqual(['2027-06-05', '2027-06-06']);
  });

  it('Then the days of the forecast have its hours, and the others the ones computed', () => {
    expect.assertions(3);
    const { weather } = sampleReport();
    const forecast = {
      rise: atHourOf(7 + 50 / 60),
      set: atHourOf(16 + 40 / 60),
      twilight: twilightOn(MONDAY, TOWN),
    };

    expect(sunOf(MONDAY, TOWN, weather)).toEqual(forecast);
    expect(sunOf(MONDAY, TOWN, undefined)).toEqual(sunOn(MONDAY, TOWN));
    expect(sunOf('2027-02-06', TOWN, weather)).toEqual(sunOn('2027-02-06', TOWN));
  });

  it.each([
    ['a minute before midnight', '2027-06-08T23:59+02:00', 0.98],
    ['a minute after it', '2027-06-09T00:01+02:00', 0.98],
    // It sets at 0:25, and the next one rises at 1:41.
    ['in the last light, after its sunset', '2027-06-09T00:50+02:00', 1],
    ['until the middle of a night that never gets dark', '2027-06-09T01:00+02:00', 1],
    ['in the first light of the next one', '2027-06-09T01:20+02:00', 0],
  ])('Then a sun that sets after midnight is up until it does: %s', (_case, moment, way) => {
    expect.assertions(1);

    const found = sunWayAt(Date.parse(moment), LATE_SUNSET, undefined);

    expect(found === undefined ? undefined : Number(found.toFixed(2))).toBe(way);
  });

  it.each([
    ['at noon it is half of its way', TOWN, 12.25, 0.5],
    ['by night it is nowhere', TOWN, 22, undefined],
    ['where it never rises it is nowhere', NORTH, 12, undefined],
    ['where it never sets it goes around in a day', SOUTH, 6, 0.25],
  ])('Then %s', (_case, place, hour, way) => {
    expect.assertions(1);

    const found = sunWayAt(atHourOf(hour), place, place === TOWN ? sampleReport().weather : undefined);

    expect(found === undefined ? undefined : Number(found.toFixed(2))).toBe(way);
  });
});
