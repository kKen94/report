import { describe, expect, it } from 'vitest';
import {
  addDays,
  dateIn,
  dayIn,
  dayLabelOf,
  dayTitleOf,
  daysBetween,
  inDays,
  shortDayOf,
  spanOf,
  weekdayOf,
} from '../../app/helpers/days.helper';

describe('Given the days helper', () => {
  describe('When it counts days', () => {
    it.each([
      ['2026-12-28', 1, '2026-12-29'],
      ['2026-12-31', 1, '2027-01-01'],
      ['2027-01-01', -1, '2026-12-31'],
      ['2028-02-28', 1, '2028-02-29'],
      // The days when the clocks change last 23 and 25 hours: they are still one day.
      ['2026-03-28', 2, '2026-03-30'],
      ['2026-10-24', 2, '2026-10-26'],
      ['2026-12-28', 0, '2026-12-28'],
    ])('Then %s and %i days make %s, and there are as many from one to the other', (day, days, other) => {
      expect.assertions(2);

      expect(addDays(day, days)).toBe(other);
      expect(daysBetween(day, other)).toBe(days);
    });
  });

  describe('When it writes a day', () => {
    it('Then it has its name, whole or short, and its number and month', () => {
      expect.assertions(4);

      expect(weekdayOf('2027-01-04')).toBe('lunedì');
      expect(shortDayOf('2027-01-04')).toEqual({ short: 'lun', number: '4' });
      expect(dayLabelOf('2027-01-04')).toBe('lunedì 4 gennaio');
      expect(dayLabelOf('2026-03-29')).toBe('domenica 29 marzo');
    });

    it.each([
      ['2027-01-04', 'il 4 gennaio', 'al 4 gennaio', 'dal 4 gennaio'],
      ['2027-01-01', 'il 1° gennaio', 'al 1° gennaio', 'dal 1° gennaio'],
      ['2027-01-08', 'l’8 gennaio', 'all’8 gennaio', 'dall’8 gennaio'],
      ['2027-01-11', 'l’11 gennaio', 'all’11 gennaio', 'dall’11 gennaio'],
    ])('Then in a sentence %s has the article its number wants', (day, itself, until, since) => {
      expect.assertions(3);

      expect(dateIn(day, 'il')).toBe(itself);
      expect(dateIn(day, 'al')).toBe(until);
      expect(dateIn(day, 'dal')).toBe(since);
    });

    it.each([
      ['2027-02-06', '2027-02-11', 'dal 6 all’11 febbraio'],
      ['2027-01-30', '2027-02-02', 'dal 30 gennaio al 2 febbraio'],
      // The same month of two years is not the same.
      ['2026-12-28', '2027-12-29', 'dal 28 dicembre al 29 dicembre'],
      ['2027-02-06', '2027-02-06', 'il 6 febbraio'],
    ])('Then the days from %s to %s say their month once, when it is one', (from, to, text) => {
      expect.assertions(1);

      expect(spanOf(from, to)).toBe(text);
    });

    it.each([
      [-3, '3 giorni fa'],
      [-1, 'ieri'],
      [0, 'oggi'],
      [1, 'domani'],
      [4, 'tra 4 giorni'],
    ])('Then one %i days away reads %s', (days, text) => {
      expect.assertions(1);

      expect(inDays(days)).toBe(text);
    });

    it.each([
      ['2026-12-20', 'il 20 dicembre'],
      ['2026-12-22', 'martedì'],
      ['2026-12-26', 'sabato'],
      ['2026-12-27', 'ieri'],
      ['2026-12-28', 'oggi'],
      ['2026-12-29', 'domani'],
      ['2026-12-30', 'mercoledì'],
      ['2027-01-03', 'domenica'],
      ['2027-01-04', 'il 4 gennaio'],
      ['2027-01-08', 'l’8 gennaio'],
    ])('Then on 28 December, %s is «%s»', (day, text) => {
      expect.assertions(1);

      expect(dayIn(day, '2026-12-28')).toBe(text);
    });

    it.each([
      ['2026-12-26', 'Sabato 26 dicembre'],
      ['2026-12-27', 'Ieri'],
      ['2026-12-28', 'Oggi'],
      ['2026-12-29', 'Domani'],
      ['2026-12-31', 'Giovedì 31 dicembre'],
    ])('Then over what there is in it, on 28 December, %s is «%s»', (day, title) => {
      expect.assertions(1);

      expect(dayTitleOf(day, '2026-12-28')).toBe(title);
    });

    it.each([['28/12/2026'], ['2026-1-5'], ['2026-13-01'], ['2026-02-30'], ['']])('Then %j is refused', day => {
      expect.assertions(1);

      expect(() => dayLabelOf(day)).toThrow('Not a day written as YYYY-MM-DD');
    });
  });
});
