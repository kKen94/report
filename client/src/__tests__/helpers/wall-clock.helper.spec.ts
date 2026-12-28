import { describe, expect, it } from 'vitest';
import { atHour, hourOf, itIs, sinceWhen, untilEnd, wallClockOf } from '../../app/helpers/wall-clock.helper';
import { MONDAY } from '../mocks/day.mock';
import { ROME } from '../mocks/place.mock';
import { atHourOf } from '../support/sample-report';

/**
 * @param text - a text with the spaces that keep two words on a line.
 * @returns it with ordinary ones, to be read here.
 */
function plain(text: string): string {
  return text.replaceAll('\u00a0', ' ');
}

describe('Given the clock on the wall of a place', () => {
  it.each([
    ['Europe/Rome', '2026-12-28', 615],
    ['Europe/Lisbon', '2026-12-28', 555],
    ['Asia/Tokyo', '2026-12-28', 1095],
    ['America/Los_Angeles', '2026-12-28', 75],
    ['Pacific/Auckland', '2026-12-28', 1335],
  ])('Then a quarter past ten in Rome is its own hour in %s', (timeZone, day, minutes) => {
    expect.assertions(1);

    expect(wallClockOf(atHourOf(10.25), timeZone)).toEqual({ day, minutes });
  });

  it('Then midnight belongs to the day it begins', () => {
    expect.assertions(2);

    expect(wallClockOf(atHourOf(0), ROME)).toEqual({ day: '2026-12-28', minutes: 0 });
    expect(wallClockOf(atHourOf(0), 'Europe/Lisbon')).toEqual({ day: '2026-12-27', minutes: 1380 });
  });

  it.each([
    [7 + 5 / 60, '7:05', 'alle 7:05', 'sono le 7:05'],
    [14, '14:00', 'alle 14', 'sono le 14:00'],
    [1, '1:00', 'all’una', 'è l’1:00'],
    [1.5, '1:30', 'all’1:30', 'è l’1:30'],
    [0, '0:00', 'a mezzanotte', 'sono le 0:00'],
    [0.25, '0:15', 'alle 0:15', 'sono le 0:15'],
  ])('Then hour %f is %s, and %s in a sentence, or %s', (hour, text, sentence, now) => {
    expect.assertions(3);

    expect(hourOf(atHourOf(hour), ROME)).toBe(text);
    expect(plain(atHour(atHourOf(hour), ROME))).toBe(sentence);
    expect(plain(itIs(atHourOf(hour), ROME))).toBe(now);
  });

  it('Then the hour of a sentence stays on the line of its first word', () => {
    expect.assertions(1);

    expect(atHour(atHourOf(14), ROME)).toBe('alle\u00a014');
  });

  it.each([
    [16, 'fino alle 16'],
    [24, 'fino a mezzanotte'],
    [25, 'fino a domani all’una'],
    [33, 'fino a domani alle 9'],
    [48, 'fino a domani a mezzanotte'],
    [49, 'fino a mercoledì'],
    [24 * 3, 'fino a mercoledì'],
    [24 * 7, 'fino a domenica'],
    [24 * 7 + 1, 'fino al 4 gennaio'],
    [24 * 12, 'fino all’8 gennaio'],
  ])('Then something that ends at hour %i of Monday goes on %s', (hour, text) => {
    expect.assertions(1);

    expect(plain(untilEnd(atHourOf(hour), MONDAY, MONDAY, ROME))).toBe(text);
  });

  it.each([
    [44, 'fino alle 20'],
    [48, 'fino a mezzanotte'],
    [51, 'fino a mercoledì alle 3'],
  ])('Then under Tuesday, read on Monday, one that ends at hour %i goes on %s', (hour, text) => {
    expect.assertions(1);

    expect(plain(untilEnd(atHourOf(hour), '2026-12-29', MONDAY, ROME))).toBe(text);
  });

  it.each([
    [10, 'alle 10'],
    // A clock a little behind the api's: still today.
    [35, 'alle 11'],
    [-2, 'ieri alle 22'],
    [-24 * 3 + 9, 'venerdì alle 9'],
    [-24 * 7 + 9, 'il 21 dicembre'],
  ])('Then something last heard of at hour %i of Monday was heard %s', (hour, text) => {
    expect.assertions(1);

    expect(plain(sinceWhen(atHourOf(hour), atHourOf(12), ROME))).toBe(text);
  });
});
