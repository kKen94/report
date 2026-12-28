import { describe, expect, it } from 'vitest';
import { gustsBetween, windsOf } from '../../src/helpers/wind.helper.ts';
import { at, hoursOf, withGusts } from '../support/sample-weather.ts';

describe('Given the gusts of each hour of a day', () => {
  it.each<[string, [number, number, number][], [number, number][]]>([
    ['a calm day', [], []],
    ['a breeze, which never gets strong', [[0, 24, 61]], []],
    ['one strong hour', [[10, 11, 62]], [[10, 11]]],
    [
      'two winds, with a calm hour between them',
      [
        [8, 10, 70],
        [11, 13, 70],
      ],
      [
        [8, 10],
        [11, 13],
      ],
    ],
    [
      'one, with a weaker hour in the middle',
      [
        [8, 10, 70],
        [10, 11, 50],
        [11, 13, 70],
      ],
      [[8, 13]],
    ],
    [
      'one that takes long to rise and to drop: only its strong hours count',
      [
        [6, 8, 55],
        [8, 10, 70],
        [10, 14, 55],
      ],
      [[8, 10]],
    ],
  ])('Then of %s it says when the wind is strong', (_case, ranges, winds) => {
    expect.assertions(1);

    expect(windsOf(withGusts(hoursOf([['cloud', 24]]), ranges))).toEqual(
      winds.map(([from, to]) => ({ from: at(from).getTime(), to: at(to).getTime() })),
    );
  });

  it('Then an hour nobody knows does not say that it has dropped', () => {
    expect.assertions(1);
    const hours = withGusts(hoursOf([['cloud', 24]]), [[8, 13, 70]]).map((hour, index) =>
      index === 10 ? { ...hour, gusts: null } : hour,
    );

    expect(windsOf(hours)).toEqual([{ from: at(8).getTime(), to: at(13).getTime() }]);
  });

  it('Then of a forecast without gusts, saved by an older release, there is no wind to tell', () => {
    expect.assertions(2);
    const hours = hoursOf([['cloud', 24]]).map(hour => ({ ...hour, gusts: null }));

    expect(windsOf(hours)).toEqual([]);
    expect(gustsBetween(hours, at(0).getTime(), at(24).getTime())).toBe('');
  });
});

describe('Given two moments of a windy day', () => {
  it.each([
    ['the whole wind', 8, 13, 'Raffiche a 90 all’ora.'],
    ['its last hours, once the strongest is over', 11, 13, 'Raffiche a 70 all’ora.'],
    ['a moment inside its strongest hour', 10.5, 13, 'Raffiche a 90 all’ora.'],
    ['a time before it', 0, 8, ''],
    ['a time after it', 13, 20, ''],
    ['an hour just as strong as a strong wind', 20, 21, 'Raffiche a 60 all’ora.'],
    ['one just under it', 21, 22, ''],
  ])('Then of %s it says the strongest gust, to the ten', (_case, from, to, sentence) => {
    expect.assertions(1);
    const hours = withGusts(hoursOf([['cloud', 24]]), [
      [8, 10, 74.9],
      [10, 11, 85],
      [11, 13, 66],
      [20, 21, 62],
      [21, 22, 61],
    ]);

    expect(gustsBetween(hours, at(from).getTime(), at(to).getTime())).toBe(sentence);
  });
});
