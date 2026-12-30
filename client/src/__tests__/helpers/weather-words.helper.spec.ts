import { describe, expect, it } from 'vitest';
import { amountOf, dampWordOf, raysWordOf, totalOf, windNameOf } from '../../app/helpers/weather-words.helper';
import { measuredDay } from '../support/sample-weather';

describe('Given a wind', () => {
  it.each([
    [0, 'da nord'],
    [22, 'da nord'],
    [23, 'da nord-est'],
    [90, 'da est'],
    [180, 'da sud'],
    [315, 'da nord-ovest'],
    [338, 'da nord'],
    [360, 'da nord'],
  ])('Then from %i degrees it blows %s', (from, name) => {
    expect.assertions(1);

    expect(windNameOf(from)).toBe(name);
  });
});

describe('Given the rays of the sun', () => {
  // The names of the World Health Organization, from the first index of each and to the last one.
  it.each([
    [0, 'raggi assenti'],
    [1, 'raggi bassi'],
    [2, 'raggi bassi'],
    [3, 'raggi moderati'],
    [5, 'raggi moderati'],
    [6, 'raggi alti'],
    [7, 'raggi alti'],
    [8, 'raggi molto alti'],
    [10, 'raggi molto alti'],
    [11, 'raggi estremi'],
    [14, 'raggi estremi'],
  ])('Then an index of %i is said %s', (index, word) => {
    expect.assertions(1);

    expect(raysWordOf(index)).toBe(word);
  });
});

describe('Given the air', () => {
  it.each([
    [0, 'aria secca'],
    [39, 'aria secca'],
    [40, 'né secca né umida'],
    [64, 'né secca né umida'],
    [65, 'aria umida'],
    [84, 'aria umida'],
    [85, 'aria molto umida'],
    [100, 'aria molto umida'],
  ])('Then with a humidity of %i in a hundred it is said %s', (humidity, word) => {
    expect.assertions(1);

    expect(dampWordOf(humidity)).toBe(word);
  });
});

describe('Given what falls', () => {
  it.each([
    [4.2, '4,2'],
    [12, '12'],
    [0.24, '0,2'],
    // A sum of tenths is not one of its own accord: this is 0.30000000000000004.
    [0.1 + 0.2, '0,3'],
  ])('Then %f is written %s', (amount, text) => {
    expect.assertions(1);

    expect(amountOf(amount)).toBe(text);
  });

  it('Then it is added up over the hours that say it, and nobody knows it when none does', () => {
    expect.assertions(3);
    const hours = measuredDay(hour => ({ rain: hour < 3 ? 1.5 : undefined, snow: undefined }));

    expect(totalOf(hours, 'rain')).toBe(4.5);
    expect(totalOf(hours, 'snow')).toBeUndefined();
    expect(totalOf(measuredDay(), 'rain')).toBe(0);
  });
});
