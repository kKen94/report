import { describe, expect, it } from 'vitest';
import { addDays, dayAt, daysBetween, startOfDay, timeAt } from '@helpers';
import { atHour, hourAt, isByDay, isDay, isTimeZone, momentOf } from '../../src/helpers/zoned-time.helper.ts';

describe('Given a moment and a place', () => {
  describe('When it is half past midnight there, and still the day before for the machine and in Greenwich', () => {
    it('Then the day, the hour and the time are the ones of the place', () => {
      expect.assertions(3);

      const instant = new Date('2026-03-28T23:30:00Z');

      expect(dayAt(instant, 'Europe/Rome')).toBe('2026-03-29');
      expect(hourAt(instant, 'Europe/Rome')).toBe(0);
      expect(timeAt(instant, 'Europe/Rome')).toBe('00:30');
    });
  });

  describe('When the same moment is read in Lisbon and in Tokyo', () => {
    it('Then each has its own hour', () => {
      expect.assertions(2);

      const instant = new Date('2027-02-10T22:05:40Z');

      expect(timeAt(instant, 'Europe/Lisbon')).toBe('22:05');
      expect(timeAt(instant, 'Asia/Tokyo')).toBe('07:05');
    });
  });
});

describe('Given a day', () => {
  it('Then it begins at the midnight of the place', () => {
    expect.assertions(1);

    expect(startOfDay('2027-01-04', 'Europe/Rome').toISOString()).toBe('2027-01-03T23:00:00.000Z');
  });

  it('Then, where the clocks skip the midnight, it begins at the first moment after', () => {
    expect.assertions(1);

    // In the Azores, on 29 March 2026, one second after 23:59:59 it is 01:00.
    expect(startOfDay('2026-03-29', 'Atlantic/Azores').toISOString()).toBe('2026-03-29T01:00:00.000Z');
  });

  it('Then an hour of it is the one the clock shows, on the day the clocks change too', () => {
    expect.assertions(2);

    expect(atHour('2026-03-28', 6, 'Europe/Rome').toISOString()).toBe('2026-03-28T05:00:00.000Z');
    expect(atHour('2026-03-29', 6, 'Europe/Rome').toISOString()).toBe('2026-03-29T04:00:00.000Z');
  });

  it.each([
    ['before seven', '2027-01-04T05:59:59Z', false],
    ['at seven', '2027-01-04T06:00:00Z', true],
    ['before nine in the evening', '2027-01-04T19:59:59Z', true],
    ['at nine in the evening', '2027-01-04T20:00:00Z', false],
    ['at noon of the day after', '2027-01-05T11:00:00Z', false],
  ])('Then people are outside from seven to nine in the evening of the place: %s', (_case, instant, expected) => {
    expect.assertions(1);

    expect(isByDay(new Date(instant), '2027-01-04', 'Europe/Rome')).toBe(expected);
  });

  it('Then the one of 23 hours and the one of 25 are counted as any other', () => {
    expect.assertions(4);

    const lengthOf = (day: string): number =>
      (startOfDay(addDays(day, 1), 'Europe/Rome').getTime() - startOfDay(day, 'Europe/Rome').getTime()) / 3_600_000;

    expect(lengthOf('2026-03-29')).toBe(23);
    expect(lengthOf('2026-10-25')).toBe(25);
    expect(addDays('2026-03-28', 3)).toBe('2026-03-31');
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31');
  });
});

describe('Given two days', () => {
  it.each([
    ['2027-01-04', '2027-01-04', 0],
    ['2026-12-30', '2027-01-04', 5],
    ['2027-01-04', '2026-12-30', -5],
    // The clocks change in between.
    ['2027-03-01', '2027-04-01', 31],
  ])('Then from %s to %s there are %d', (from, to, days) => {
    expect.assertions(1);

    expect(daysBetween(from, to)).toBe(days);
  });
});

describe('Given what somebody wrote as a day', () => {
  it.each(['2027-02-28', '2028-02-29'])('Then %s is one', text => {
    expect.assertions(1);

    expect(isDay(text)).toBe(true);
  });

  it.each(['2027-02-29', '2027-13-01', '2027-2-3', '3 febbraio', '', '2027-02-28T10:00'])('Then %j is not', text => {
    expect.assertions(1);

    expect(isDay(text)).toBe(false);
  });
});

describe('Given the name of a time zone', () => {
  it('Then the ones Node knows are told from the others', () => {
    expect.assertions(6);

    expect(isTimeZone('Atlantic/Azores')).toBe(true);
    expect(isTimeZone('W. Europe Standard Time')).toBe(false);
    expect(isTimeZone('')).toBe(false);
    expect(isTimeZone('+01:00')).toBe(true);
    expect(isTimeZone('2027-01-05T00:00Z')).toBe(false);
    expect(isTimeZone('T10+01')).toBe(false);
  });
});

describe('Given what a clock shows somewhere', () => {
  it('Then it is read as the moment it is there', () => {
    expect.assertions(1);

    expect(momentOf({ year: 2027, month: 1, day: 25, hour: 9, minute: 30 }, 'Asia/Tokyo').toISOString()).toBe(
      '2027-01-25T00:30:00.000Z',
    );
  });

  it('Then an hour the clocks skip goes on from the one before, and of one that comes twice it is the first', () => {
    expect.assertions(2);

    const skipped = { year: 2026, month: 3, day: 29, hour: 2, minute: 30 };
    const twice = { year: 2026, month: 10, day: 25, hour: 2, minute: 30 };

    expect(momentOf(skipped, 'Europe/Rome').toISOString()).toBe('2026-03-29T01:30:00.000Z');
    expect(momentOf(twice, 'Europe/Rome').toISOString()).toBe('2026-10-25T00:30:00.000Z');
  });
});
