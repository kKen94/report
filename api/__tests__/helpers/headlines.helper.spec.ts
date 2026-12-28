import { describe, expect, it } from 'vitest';
import { headlinesOf } from '@helpers';
import type { Condition, WeatherDay, WeatherHour } from '@models';
import { MIDNIGHT } from '../mocks/day.mock.ts';
import { ROME } from '../mocks/place.mock.ts';
import { at, daysOf, hoursOf, withGusts } from '../support/sample-weather.ts';

/**
 * @param hours - the hours.
 * @param days - the days.
 * @param when - the hour from the first midnight the sentence is read at.
 * @returns the sentence of that moment, as the page shows it.
 */
function saidAt(hours: WeatherHour[], days: WeatherDay[], when: number): string {
  const headline = headlinesOf(hours, days, ROME).findLast(({ from }) => from <= at(when));
  return `${headline?.lead ?? ''} ${headline?.rest ?? ''}`;
}

describe('Given the sentences of the first three days', () => {
  describe('When the sky does not change', () => {
    it('Then the ones that say the same are one, and each begins when it becomes true', () => {
      expect.assertions(2);

      const headlines = headlinesOf(hoursOf([['clear', 72]]), daysOf(['clear', 'clear', 'cloud']), ROME);

      expect(headlines.map(({ lead, rest }) => `${lead} ${rest}`)).toEqual([
        'Cielo pulito stanotte. Oggi c’è il sole.',
        'Sole fino alle 16:45. Serve la giacca.',
        'Esci adesso, il sole cala alle 16:45.',
        'Cielo pulito stanotte. Domani ancora sole.',
        'Cielo pulito stanotte. Oggi ancora sole.',
        'Sole fino alle 16:45. Serve la giacca.',
        'Esci adesso, il sole cala alle 16:45.',
        'Cielo pulito stanotte. Domani è grigio.',
        'Cielo pulito stanotte. Oggi è grigio.',
        'Sole fino alle 16:45. Serve la giacca.',
        'Esci adesso, il sole cala alle 16:45.',
        'Cielo pulito stanotte. Domani si vedrà.',
      ]);
      expect(headlines.map(({ from }) => (from.getTime() - MIDNIGHT) / 3_600_000)).toEqual([
        0,
        5,
        16.75 - 70 / 60,
        16.75,
        24,
        29,
        40.75 - 70 / 60,
        40.75,
        48,
        53,
        64.75 - 70 / 60,
        64.75,
      ]);
    });

    it('Then with no hours there is nothing to say', () => {
      expect.assertions(1);

      expect(headlinesOf([], [], ROME)).toEqual([]);
    });
  });

  describe('When something is falling', () => {
    it.each<[Condition, string]>([
      ['storm', 'Temporale fino alle 11. Aspetta a uscire.'],
      ['snow', 'Nevica fino alle 11. Parti mezz’ora prima.'],
      ['rain', 'Piove fino alle 11. Prendi l’ombrello.'],
      ['drizzle', 'Due gocce fino alle 11. Basta il cappuccio.'],
      ['shower', 'Due gocce fino alle 11. Basta il cappuccio.'],
      ['fog', 'Nebbia fino alle 11. Se guidi, vai piano.'],
    ])('Then a %s says until when, and never that it is over', (condition, expected) => {
      expect.assertions(1);

      const hours = hoursOf([
        ['cloud', 8],
        [condition, 3],
        ['cloud', 61],
      ]);

      expect(saidAt(hours, daysOf(['cloud', 'cloud', 'cloud']), 9.5)).toBe(expected);
    });

    it.each([
      ['to midnight', 24, 14, 'Piove fino a mezzanotte. Prendi l’ombrello.'],
      ['into the night', 27, 14, 'Piove fino a stanotte. Prendi l’ombrello.'],
      ['into the night, said in the evening', 27, 21, 'Piove fino alle 3. Domani grigio, ma non piove.'],
      ['to the first hour', 25, 22, 'Piove fino all’una. Domani grigio, ma non piove.'],
      ['to when people are up', 30, 14, 'Piove fino a stanotte. Prendi l’ombrello.'],
      ['to the next morning', 31, 14, 'Piove fino a domani. Prendi l’ombrello.'],
      ['to the midnight of tomorrow', 48, 14, 'Piove fino a domani. Prendi l’ombrello.'],
      ['to the hour after it', 49, 14, 'Piove fino a mercoledì. Prendi l’ombrello.'],
      ['for more than a day', 60, 14, 'Piove fino a mercoledì. Prendi l’ombrello.'],
    ])('Then a rain that goes on %s is said as a person would', (_case, end, when, expected) => {
      expect.assertions(1);

      const hours = hoursOf([
        ['cloud', 12],
        ['rain', end - 12],
        ['cloud', 72],
      ]);

      expect(saidAt(hours, daysOf(['cloud', 'cloud', 'cloud']), when)).toBe(expected);
    });

    it('Then in the small hours the night to come is not called as the one there is', () => {
      expect.assertions(1);

      const hours = hoursOf([
        ['rain', 51],
        ['cloud', 21],
      ]);

      expect(saidAt(hours, daysOf(['rain', 'rain', 'cloud']), 25)).toBe(
        'Piove fino alla prossima notte. Oggi piove ancora.',
      );
    });

    it.each<[string, [Condition, number, number], [Condition, number, number], number, string]>([
      ['a rain after some drops', ['drizzle', 8, 3], ['rain', 14, 3], 9, 'Piove dalle 14 alle 17. Intanto due gocce.'],
      ['a long rain after the fog', ['fog', 8, 3], ['rain', 14, 6], 9, 'Piove dalle 14 alle 20. Intanto c’è nebbia.'],
      ['the fog after some drops', ['drizzle', 8, 3], ['fog', 14, 3], 9, 'Nebbia dalle 14. Intanto due gocce.'],
      ['a rain of the evening', ['drizzle', 8, 9], ['rain', 21, 2], 15.5, 'Stasera piove. Intanto due gocce.'],
      ['a rain of the night', ['fog', 17, 4], ['rain', 26, 3], 19, 'Stanotte piove. Intanto c’è nebbia.'],
    ])('Then %s is said first, because it is worse', (_case, now, later, when, expected) => {
      expect.assertions(1);

      const hours = hoursOf([
        ['cloud', now[1]],
        [now[0], now[2]],
        ['cloud', later[1] - now[1] - now[2]],
        [later[0], later[2]],
        ['cloud', 72],
      ]);

      expect(saidAt(hours, daysOf(['cloud', 'cloud', 'cloud']), when)).toBe(expected);
    });

    it.each<[string, [Condition, number, number], [Condition, number, number], string]>([
      ['a rain of the evening', ['drizzle', 8, 3], ['rain', 21, 2], 'Due gocce fino alle 11. Basta il cappuccio.'],
      ['some drops after the fog', ['fog', 8, 3], ['drizzle', 14, 3], 'Nebbia fino alle 11. Se guidi, vai piano.'],
      ['the fog after a rain', ['rain', 8, 3], ['fog', 14, 3], 'Piove fino alle 11. Prendi l’ombrello.'],
      ['another rain', ['rain', 8, 3], ['rain', 14, 3], 'Piove fino alle 11. Prendi l’ombrello.'],
    ])('Then in the morning %s waits', (_case, now, later, expected) => {
      expect.assertions(1);

      const hours = hoursOf([
        ['cloud', now[1]],
        [now[0], now[2]],
        ['cloud', later[1] - now[1] - now[2]],
        [later[0], later[2]],
        ['cloud', 72],
      ]);

      expect(saidAt(hours, daysOf(['cloud', 'cloud', 'cloud']), 9)).toBe(expected);
    });

    it('Then a rain that stops for an hour comes and goes, and a light one that becomes real is one rain', () => {
      expect.assertions(1);

      const hours = hoursOf([
        ['shower', 9],
        ['rain', 2],
        ['cloud', 1],
        ['drizzle', 2],
        ['cloud', 58],
      ]);

      expect(saidAt(hours, daysOf(['rain', 'cloud', 'cloud']), 8)).toBe(
        'Piove a tratti fino alle 14. Prendi l’ombrello.',
      );
    });

    it.each<[Condition, Condition, string]>([
      ['rain', 'storm', 'Temporale alle 17. Intanto piove.'],
      ['drizzle', 'snow', 'Neve dalle 17. Intanto due gocce.'],
      ['fog', 'storm', 'Temporale alle 17. Intanto c’è nebbia.'],
      ['snow', 'storm', 'Temporale alle 17. Intanto nevica.'],
      ['storm', 'snow', 'Temporale fino alle 17. Aspetta a uscire.'],
    ])('Then in a %s, a %s that comes the same day is said first, unless it is not as bad', (now, later, expected) => {
      expect.assertions(1);

      const hours = hoursOf([
        ['cloud', 12],
        [now, 5],
        [later, 2],
        ['cloud', 53],
      ]);

      expect(saidAt(hours, daysOf([later, 'cloud', 'cloud']), 13)).toBe(expected);
    });

    it('Then the rain left after a storm is good news, and a storm of the next day waits', () => {
      expect.assertions(2);

      const after = hoursOf([
        ['storm', 10],
        ['rain', 3],
        ['cloud', 59],
      ]);
      const before = hoursOf([
        ['rain', 10],
        ['cloud', 20],
        ['storm', 42],
      ]);

      expect(saidAt(after, daysOf(['storm', 'cloud', 'cloud']), 11)).toBe('Il peggio è passato. Piove fino alle 13.');
      expect(saidAt(before, daysOf(['rain', 'storm', 'storm']), 8)).toBe('Piove fino alle 10. Prendi l’ombrello.');
    });
  });

  describe('When something is about to fall', () => {
    it.each<[Condition, number, number, string]>([
      ['storm', 10, 2, 'Temporale alle 10. Aspetta a uscire.'],
      ['storm', 12, 2, 'Temporale alle 12. Rientra prima.'],
      ['storm', 17, 2, 'Temporale alle 17. Rientra prima.'],
      ['storm', 21, 1, 'Temporale alle 21. Rientra prima.'],
      ['snow', 13, 5, 'Neve dalle 13. Parti mezz’ora prima.'],
      ['snow', 21, 5, 'Neve dalle 21. Rientra prima.'],
      ['rain', 14, 4, 'Esci prima delle 14, poi piove.'],
      ['rain', 14, 3, 'Piove dalle 14 alle 17. Esci prima o aspetta.'],
      ['shower', 11, 2, 'Due gocce alle 11. Durano poco.'],
      ['drizzle', 11, 3, 'Due gocce alle 11. Basta il cappuccio.'],
      ['fog', 9, 2, 'Nebbia dalle 9. Se guidi, vai piano.'],
      ['fog', 12, 2, 'Nebbia dalle 12. Meglio rientrare prima.'],
      ['fog', 18, 9, 'Nebbia dalle 18. Meglio rientrare prima.'],
    ])('Then at eight in the morning a %s from %i, for %i hours, is said', (condition, from, length, expected) => {
      expect.assertions(1);

      const hours = hoursOf([
        ['cloud', from],
        [condition, length],
        ['cloud', 72],
      ]);

      expect(saidAt(hours, daysOf(['cloud', 'cloud', 'cloud']), 8)).toBe(expected);
    });

    it('Then the worst of the day is said, not the first', () => {
      expect.assertions(1);

      const hours = hoursOf([
        ['cloud', 10],
        ['fog', 1],
        ['cloud', 1],
        ['rain', 5],
        ['cloud', 55],
      ]);

      expect(saidAt(hours, daysOf(['rain', 'cloud', 'cloud']), 8)).toBe('Esci prima delle 12, poi piove.');
    });

    it('Then the rain of an evening waits for the afternoon, and at the sunset it is said', () => {
      expect.assertions(3);

      const hours = hoursOf([
        ['clear', 23],
        ['rain', 3],
        ['clear', 46],
      ]);
      const days = daysOf(['clear', 'clear', 'clear']);

      expect(saidAt(hours, days, 8)).toBe('Sole fino alle 16:45. Serve la giacca.');
      expect(saidAt(hours, days, 16.8)).toBe('Stasera piove. Comincia alle 23.');
      expect(saidAt(hours, days, 19)).toBe('Stasera piove. Comincia alle 23.');
    });

    it.each<[Condition, Condition, string]>([
      ['storm', 'storm', 'Stanotte temporale. Domani ancora temporali.'],
      ['snow', 'snow', 'Stanotte nevica. Domani nevica ancora.'],
      ['rain', 'rain', 'Stanotte piove. Domani piove ancora.'],
      ['rain', 'cloud', 'Stanotte piove. Domani grigio, ma non piove.'],
      ['drizzle', 'shower', 'Stanotte due gocce. Domani ancora due gocce.'],
      ['fog', 'fog', 'Stanotte c’è nebbia. Domani c’è ancora nebbia.'],
    ])('Then a %s of the night is said from the sunset on, with how tomorrow is', (condition, tomorrow, expected) => {
      expect.assertions(1);

      const hours = hoursOf([
        ['cloud', 26],
        [condition, 3],
        ['cloud', 43],
      ]);

      expect(saidAt(hours, daysOf(['cloud', tomorrow, 'cloud']), 18)).toBe(expected);
    });

    it('Then after midnight it is still said, and what comes before it is said first', () => {
      expect.assertions(2);

      const hours = hoursOf([
        ['cloud', 2],
        ['rain', 2],
        ['cloud', 17],
        ['fog', 2],
        ['cloud', 2],
        ['rain', 2],
      ]);
      const days = daysOf(['cloud', 'cloud', 'cloud']);

      expect(saidAt(hours, days, 1)).toBe('Stanotte piove. Oggi grigio, ma non piove.');
      expect(saidAt(hours, days, 20.5)).toBe('Nebbia dalle 21. Meglio rientrare prima.');
    });
  });

  describe('When the wind is strong', () => {
    const GREY = daysOf(['cloud', 'cloud', 'cloud']);

    it.each<[string, [number, number, number][], number, string]>([
      ['while it blows', [[8, 17, 72]], 9.5, 'Vento forte fino alle 17. Raffiche a 70 all’ora.'],
      [
        'after its worst hour',
        [
          [8, 9, 95],
          [9, 17, 72],
        ],
        9.5,
        'Vento forte fino alle 17. Raffiche a 70 all’ora.',
      ],
      ['until the day after', [[8, 34, 76]], 9.5, 'Vento forte fino a domani. Raffiche a 80 all’ora.'],
      ['for more than a day', [[8, 60, 76]], 9.5, 'Vento forte fino a mercoledì. Raffiche a 80 all’ora.'],
      ['late in the evening', [[20, 26, 72]], 22, 'Vento forte fino alle 2. Raffiche a 70 all’ora.'],
      ['before it begins', [[14, 18, 88]], 9.5, 'Vento forte dalle 14 alle 18. Raffiche a 90 all’ora.'],
      ['before one that goes on in the night', [[14, 26, 88]], 9.5, 'Vento forte dalle 14. Raffiche a 90 all’ora.'],
      ['in the morning, for the evening', [[21, 23, 72]], 9.5, 'Grigio ma asciutto. Niente ombrello.'],
      [
        'in the afternoon, for the evening',
        [[21, 23, 72]],
        15.5,
        'Vento forte dalle 21 alle 23. Raffiche a 70 all’ora.',
      ],
      [
        'in the morning, for a severe evening',
        [[21, 23, 90]],
        9.5,
        'Vento forte dalle 21 alle 23. Raffiche a 90 all’ora.',
      ],
      ['in the evening, for the night', [[26, 30, 72]], 21, 'Stanotte vento forte. Raffiche a 70 all’ora.'],
      ['once it has dropped', [[8, 12, 72]], 12.5, 'Grigio ma asciutto. Niente ombrello.'],
    ])('Then %s it is said as a person would', (_case, gusts, when, expected) => {
      expect.assertions(1);

      expect(saidAt(withGusts(hoursOf([['cloud', 72]]), gusts), GREY, when)).toBe(expected);
    });

    it.each<[Condition, number, string]>([
      ['storm', 72, 'Temporale fino alle 17. Raffiche a 70 all’ora.'],
      ['snow', 104, 'Nevica fino alle 17. Raffiche a 100 all’ora.'],
      ['rain', 72, 'Piove fino alle 17. Raffiche a 70 all’ora.'],
      ['rain', 90, 'Vento forte fino alle 18. Raffiche a 90 all’ora.'],
      ['drizzle', 72, 'Vento forte fino alle 18. Raffiche a 70 all’ora.'],
    ])(
      'Then in a %s, with gusts at %i, the worst of the two is said, and how strong it blows',
      (sky, gusts, expected) => {
        expect.assertions(1);

        const hours = hoursOf([
          ['cloud', 8],
          [sky, 9],
          ['cloud', 55],
        ]);

        expect(saidAt(withGusts(hours, [[8, 18, gusts]]), GREY, 9.5)).toBe(expected);
      },
    );

    it.each<[Condition, number, string]>([
      ['storm', 17, 'Temporale alle 17. Raffiche a 70 all’ora.'],
      ['snow', 13, 'Neve dalle 13. Raffiche a 70 all’ora.'],
      ['rain', 13, 'Piove dalle 13 alle 18. Raffiche a 70 all’ora.'],
      ['rain', 20, 'Stasera piove. Raffiche a 70 all’ora.'],
      ['rain', 26, 'Stanotte piove. Raffiche a 70 all’ora.'],
    ])('Then a %s from %i that brings the wind is said with it', (sky, from, expected) => {
      expect.assertions(1);

      const hours = hoursOf([
        ['cloud', from],
        [sky, 5],
        ['cloud', 72],
      ]);

      expect(saidAt(withGusts(hours, [[from + 1, from + 4, 72]]), GREY, from === 13 ? 9.5 : 16.8)).toBe(expected);
    });

    it.each<[string, [Condition, number][], [number, number, number][], string]>([
      [
        'a severe wind in a rain',
        [
          ['rain', 20],
          ['cloud', 52],
        ],
        [[14, 17, 90]],
        'Vento forte dalle 14 alle 17. Intanto piove.',
      ],
      [
        'a storm in a rain with the wind',
        [
          ['rain', 12],
          ['cloud', 5],
          ['storm', 2],
          ['cloud', 53],
        ],
        [[8, 12, 72]],
        'Temporale alle 17. Intanto piove e c’è vento.',
      ],
      [
        'a storm in a rain with a severe wind',
        [
          ['rain', 12],
          ['cloud', 5],
          ['storm', 2],
          ['cloud', 53],
        ],
        [[8, 19, 95]],
        'Temporale alle 17. Intanto piove e c’è vento.',
      ],
    ])('Then %s, later the same day, is said first', (_case, spec, gusts, expected) => {
      expect.assertions(1);

      expect(saidAt(withGusts(hoursOf(spec), gusts), GREY, 9.5)).toBe(expected);
    });

    it.each<[string, [Condition, number, number], [number, number, number], number, string]>([
      ['a storm of the afternoon', ['storm', 17, 2], [8, 12, 72], 9.5, 'Temporale alle 17. Intanto c’è vento forte.'],
      ['a storm it blows in', ['storm', 17, 2], [8, 20, 72], 9.5, 'Temporale alle 17. Raffiche a 70 all’ora.'],
      ['a storm, in a severe wind', ['storm', 17, 2], [8, 20, 95], 9.5, 'Temporale alle 17. Raffiche a 100 all’ora.'],
      ['a snowfall of the afternoon', ['snow', 15, 1], [8, 12, 84], 9.5, 'Neve dalle 15. Intanto c’è vento forte.'],
      ['a snowfall it blows in', ['snow', 15, 5], [5, 23, 72], 14.9, 'Neve dalle 15. Raffiche a 70 all’ora.'],
      ['a rain it blows in', ['rain', 10, 8], [5, 23, 72], 7, 'Piove dalle 10 alle 18. Raffiche a 70 all’ora.'],
      ['a rain after it', ['rain', 13, 7], [6, 12, 72], 7, 'Piove dalle 13 alle 20. Intanto c’è vento forte.'],
      ['a rain of the evening', ['rain', 21, 2], [6, 19, 72], 16, 'Stasera piove. Intanto c’è vento forte.'],
      ['a storm of the night', ['storm', 26, 2], [16, 23, 72], 21, 'Stanotte temporale. Intanto c’è vento forte.'],
      ['a rain of the night', ['rain', 27, 3], [16, 32, 72], 25, 'Stanotte piove. Raffiche a 70 all’ora.'],
    ])('Then while it blows, %s is said as if it did not, and the wind beside it', (_case, falls, wind, when, said) => {
      expect.assertions(1);

      const [sky, from, length] = falls;
      const hours = hoursOf([
        ['cloud', from],
        [sky, length],
        ['cloud', 72],
      ]);

      expect(saidAt(withGusts(hours, [wind]), GREY, when)).toBe(said);
    });

    it.each<[string, [Condition, number, number], [number, number, number], string]>([
      ['a rain of the evening', ['rain', 21, 2], [6, 12, 72], 'Vento forte fino alle 12. Raffiche a 70 all’ora.'],
      ['a light rain', ['drizzle', 13, 4], [6, 12, 72], 'Vento forte fino alle 12. Raffiche a 70 all’ora.'],
      ['the fog', ['fog', 13, 4], [6, 12, 72], 'Vento forte fino alle 12. Raffiche a 70 all’ora.'],
      ['a rain, when it is severe', ['rain', 10, 4], [6, 16, 95], 'Vento forte fino alle 16. Raffiche a 100 all’ora.'],
      ['a storm of the next day', ['storm', 38, 2], [6, 12, 72], 'Vento forte fino alle 12. Raffiche a 70 all’ora.'],
    ])('Then in the morning it is said before %s', (_case, [sky, from, length], wind, said) => {
      expect.assertions(1);

      const hours = hoursOf([
        ['cloud', from],
        [sky, length],
        ['cloud', 72],
      ]);

      expect(saidAt(withGusts(hours, [wind]), GREY, 7)).toBe(said);
    });

    it('Then in a light rain the one of the evening is said as something else', () => {
      expect.assertions(1);

      const hours = hoursOf([
        ['drizzle', 18],
        ['cloud', 2],
        ['rain', 3],
        ['cloud', 49],
      ]);

      expect(saidAt(withGusts(hours, [[10, 19, 72]]), GREY, 16)).toBe(
        'Stasera piove. Intanto due gocce e vento forte.',
      );
    });

    it('Then the gusts of the days after are not the ones of what begins today', () => {
      expect.assertions(3);

      const drizzle = hoursOf([
        ['cloud', 15],
        ['drizzle', 40],
        ['cloud', 17],
      ]);
      const growing = withGusts(hoursOf([['cloud', 72]]), [
        [17, 40, 72],
        [40, 50, 104],
      ]);

      expect(saidAt(withGusts(drizzle, [[36, 40, 72]]), GREY, 12)).toBe('Due gocce alle 15. Basta il cappuccio.');
      expect(saidAt(growing, GREY, 12)).toBe('Vento forte dalle 17. Raffiche a 70 all’ora.');
      expect(saidAt(growing, GREY, 18)).toBe('Vento forte fino a mercoledì. Raffiche a 100 all’ora.');
    });

    it('Then when a severe one comes in the night, the rain left after a storm is not the end of the worst', () => {
      expect.assertions(3);

      const hours = hoursOf([
        ['storm', 10],
        ['rain', 6],
        ['cloud', 56],
      ]);

      expect(saidAt(hours, GREY, 14)).toBe('Il peggio è passato. Piove fino alle 16.');
      expect(saidAt(withGusts(hours, [[24, 28, 95]]), GREY, 12)).toBe('Il peggio è passato. Piove fino alle 16.');
      expect(saidAt(withGusts(hours, [[24, 28, 95]]), GREY, 14)).toBe('Piove fino alle 16. Prendi l’ombrello.');
    });

    it('Then once it has dropped, what comes later is said as on any other day', () => {
      expect.assertions(1);

      const hours = hoursOf([
        ['cloud', 15],
        ['snow', 1],
        ['cloud', 56],
      ]);

      expect(saidAt(withGusts(hours, [[8, 12, 84]]), GREY, 12)).toBe('Neve dalle 15. Parti mezz’ora prima.');
    });

    it.each<[string, [number, number, number][], number, string]>([
      [
        'in the night before',
        [
          [3, 4, 92],
          [4, 20, 66],
        ],
        7,
        'Piove fino alle 20. Raffiche a 70 all’ora.',
      ],
      [
        'the day after',
        [
          [4, 38, 66],
          [38, 41, 95],
        ],
        12,
        'Piove fino alle 20. Raffiche a 70 all’ora.',
      ],
      [
        'later the same day',
        [
          [4, 18, 66],
          [18, 19, 92],
        ],
        12,
        'Vento forte fino alle 19. Raffiche a 90 all’ora.',
      ],
      [
        'in the night to come, said in the evening',
        [
          [4, 27, 66],
          [27, 28, 92],
        ],
        18,
        'Vento forte fino a stanotte. Raffiche a 90 all’ora.',
      ],
      [
        'the next morning, said in the evening',
        [
          [4, 30, 66],
          [30, 31, 92],
        ],
        18,
        'Piove fino alle 20. Raffiche a 70 all’ora.',
      ],
    ])('Then one that is severe %s goes before the rain only if that is still of today', (_case, gusts, when, said) => {
      expect.assertions(1);

      const hours = hoursOf([
        ['cloud', 6],
        ['rain', 14],
        ['cloud', 52],
      ]);

      expect(saidAt(withGusts(hours, gusts), GREY, when)).toBe(said);
    });

    it.each<[Condition, [number, number, number], number, string]>([
      ['drizzle', [12, 19, 72], 10, 'Vento forte dalle 12 alle 19. Intanto due gocce.'],
      ['fog', [12, 19, 72], 10, 'Vento forte dalle 12 alle 19. Intanto c’è nebbia.'],
      ['drizzle', [21, 23, 72], 10, 'Due gocce fino alle 20. Basta il cappuccio.'],
      ['drizzle', [26, 29, 72], 18, 'Stanotte vento forte. Intanto due gocce.'],
    ])('Then in a %s a wind still to come is said first, when it is time', (sky, gusts, when, said) => {
      expect.assertions(1);

      const hours = hoursOf([
        ['cloud', 8],
        [sky, 12],
        ['cloud', 52],
      ]);

      expect(saidAt(withGusts(hours, [gusts]), GREY, when)).toBe(said);
    });

    it('Then a wind still to come waits for its time to be in the sentence of the rain', () => {
      expect.assertions(2);

      const hours = withGusts(
        hoursOf([
          ['cloud', 8],
          ['rain', 12],
          ['cloud', 52],
        ]),
        [[16, 19, 72]],
      );

      expect(saidAt(hours, GREY, 9.5)).toBe('Piove fino alle 20. Prendi l’ombrello.');
      expect(saidAt(hours, GREY, 16.5)).toBe('Piove fino alle 20. Raffiche a 70 all’ora.');
    });

    it('Then with two winds in the same rain, each is said while it blows, and none between them', () => {
      expect.assertions(4);

      const hours = withGusts(
        hoursOf([
          ['cloud', 8],
          ['rain', 12],
          ['cloud', 52],
        ]),
        [
          [8, 10, 72],
          [14, 16, 84],
        ],
      );

      expect(saidAt(hours, GREY, 8)).toBe('Piove fino alle 20. Raffiche a 80 all’ora.');
      expect(saidAt(hours, GREY, 10)).toBe('Piove fino alle 20. Prendi l’ombrello.');
      expect(saidAt(hours, GREY, 14)).toBe('Piove fino alle 20. Raffiche a 80 all’ora.');
      expect(saidAt(hours, GREY, 16)).toBe('Piove fino alle 20. Prendi l’ombrello.');
    });

    it('Then a wind of the evening is said before a rain of the night', () => {
      expect.assertions(1);

      const hours = hoursOf([
        ['cloud', 26],
        ['rain', 3],
        ['cloud', 43],
      ]);

      expect(saidAt(withGusts(hours, [[21, 23, 72]]), GREY, 19)).toBe(
        'Vento forte dalle 21 alle 23. Raffiche a 70 all’ora.',
      );
    });

    it('Then in a rain the worst of what is still to come is said, as on a dry day', () => {
      expect.assertions(2);

      const before = (later: [Condition, number][]): string =>
        saidAt(withGusts(hoursOf([['cloud', 8], ['rain', 5], ...later]), [[14, 15, 95]]), GREY, 9.5);

      expect(
        before([
          ['cloud', 3],
          ['snow', 2],
          ['storm', 1],
          ['cloud', 53],
        ]),
      ).toBe('Temporale alle 18. Intanto piove.');
      expect(before([['cloud', 59]])).toBe('Vento forte dalle 14 alle 15. Intanto piove.');
    });

    it('Then after a storm the worst is not over while it blows', () => {
      expect.assertions(1);

      const hours = hoursOf([
        ['storm', 10],
        ['rain', 3],
        ['cloud', 59],
      ]);

      expect(saidAt(withGusts(hours, [[8, 13, 72]]), GREY, 11)).toBe('Piove fino alle 13. Raffiche a 70 all’ora.');
    });

    it('Then a rain that goes on tomorrow does not say an hour that would be taken for one of today', () => {
      expect.assertions(2);

      const rainFor = (length: number): string =>
        saidAt(
          withGusts(
            hoursOf([
              ['cloud', 14],
              ['rain', length],
              ['cloud', 58 - length],
            ]),
            [[15, 20, 72]],
          ),
          GREY,
          9.5,
        );

      expect(rainFor(10)).toBe('Piove dalle 14 a mezzanotte. Raffiche a 70 all’ora.');
      expect(rainFor(28)).toBe('Piove dalle 14. Raffiche a 70 all’ora.');
    });

    it('Then of a wind that grows by day the evening says how strong it is in the night', () => {
      expect.assertions(2);

      const hours = withGusts(hoursOf([['cloud', 72]]), [
        [26, 30, 72],
        [30, 36, 104],
      ]);

      expect(saidAt(hours, GREY, 21)).toBe('Stanotte vento forte. Raffiche a 70 all’ora.');
      expect(saidAt(hours, GREY, 29)).toBe('Vento forte fino alle 12. Raffiche a 100 all’ora.');
    });

    it('Then the wind of the morning is not in the sentence of a rain of the night', () => {
      expect.assertions(1);

      const hours = hoursOf([
        ['cloud', 26],
        ['rain', 14],
        ['cloud', 32],
      ]);

      expect(saidAt(withGusts(hours, [[34, 38, 72]]), GREY, 21)).toBe('Stanotte piove. Domani vento forte.');
    });

    it.each<[string, Condition, [number, number, number], string]>([
      ['a strong wind', 'cloud', [34, 40, 72], 'Domani vento forte.'],
      ['a strong wind in the sun', 'clear', [34, 40, 72], 'Domani vento forte.'],
      ['the first two hours of the day', 'cloud', [31, 33, 72], 'Domani vento forte.'],
      ['the last two hours of the day', 'cloud', [43, 45, 72], 'Domani vento forte.'],
      ['a single hour of wind', 'cloud', [34, 35, 72], 'Domani grigio, ma non piove.'],
      ['a wind that drops in the first hour of the day', 'cloud', [29, 32, 72], 'Domani grigio, ma non piove.'],
      ['a wind that begins in the last one', 'cloud', [44, 48, 72], 'Domani grigio, ma non piove.'],
      ['a wind of the day after', 'cloud', [58, 64, 95], 'Domani grigio, ma non piove.'],
      ['a strong wind and the rain', 'rain', [34, 40, 72], 'Domani piove ancora.'],
      ['a severe hour in the rain', 'rain', [34, 35, 95], 'Domani vento forte.'],
      ['a severe wind and a storm', 'storm', [34, 40, 95], 'Domani temporali.'],
      ['a severe wind and the snow', 'snow', [34, 40, 95], 'Domani nevica.'],
    ])('Then of a tomorrow with %s the evening says the worst', (_case, tomorrow, gusts, expected) => {
      expect.assertions(1);

      const hours = hoursOf([
        ['rain', 23],
        ['cloud', 49],
      ]);

      expect(saidAt(withGusts(hours, [gusts]), daysOf(['rain', tomorrow, 'cloud']), 21)).toBe(
        `Piove fino alle 23. ${expected}`,
      );
    });

    it('Then neither its gusts after nine in the evening nor an hour nobody knows them of make tomorrow severe', () => {
      expect.assertions(2);

      const days = daysOf(['rain', 'rain', 'cloud']);
      const hours = withGusts(
        hoursOf([
          ['rain', 23],
          ['cloud', 49],
        ]),
        [
          [34, 46, 72],
          [46, 47, 95],
        ],
      );
      const unknown = hours.map((hour, index) => (index === 36 ? { ...hour, gusts: null } : hour));

      expect(saidAt(hours, days, 21)).toBe('Piove fino alle 23. Domani piove ancora.');
      expect(saidAt(unknown, days, 21)).toBe('Piove fino alle 23. Domani piove ancora.');
    });

    it('Then after midnight it is the wind of the day about to begin', () => {
      expect.assertions(1);

      const hours = hoursOf([
        ['rain', 2],
        ['cloud', 70],
      ]);

      expect(saidAt(withGusts(hours, [[14, 18, 72]]), GREY, 1)).toBe('Piove fino alle 2. Oggi vento forte.');
    });
  });

  describe('When the night brings something worse than the evening', () => {
    it.each<[string, [Condition, number][], number, string]>([
      [
        'a storm after a few drops of the night',
        [
          ['cloud', 25],
          ['drizzle', 1],
          ['cloud', 1],
          ['storm', 3],
          ['cloud', 42],
        ],
        21,
        'Stanotte temporale. Domani grigio, ma non piove.',
      ],
      [
        'a storm after a few drops of the evening',
        [
          ['cloud', 23],
          ['drizzle', 1],
          ['cloud', 2],
          ['storm', 2],
          ['cloud', 44],
        ],
        21,
        'Stanotte temporale. Domani grigio, ma non piove.',
      ],
      [
        'a storm while it rains',
        [
          ['cloud', 18],
          ['rain', 5],
          ['cloud', 3],
          ['storm', 2],
          ['cloud', 44],
        ],
        21,
        'Stanotte temporale. Intanto piove.',
      ],
      [
        'a storm of the evening before the one of the night',
        [
          ['cloud', 22],
          ['storm', 1],
          ['cloud', 3],
          ['storm', 2],
          ['cloud', 44],
        ],
        20,
        'Temporale alle 22. Rientra prima.',
      ],
      [
        'a storm of the evening after the fog, before the one of the night',
        [
          ['cloud', 20],
          ['fog', 1],
          ['cloud', 1],
          ['storm', 1],
          ['cloud', 3],
          ['storm', 2],
          ['cloud', 44],
        ],
        19,
        'Temporale alle 22. Rientra prima.',
      ],
    ])('Then %s is said in the evening', (_case, spec, when, expected) => {
      expect.assertions(1);

      expect(saidAt(hoursOf(spec), daysOf(['cloud', 'cloud', 'cloud']), when)).toBe(expected);
    });

    it('Then the worst is not over while another storm is on its way', () => {
      expect.assertions(1);

      const hours = hoursOf([
        ['cloud', 13],
        ['storm', 1],
        ['rain', 8],
        ['cloud', 3],
        ['storm', 5],
        ['cloud', 42],
      ]);

      expect(saidAt(hours, daysOf(['storm', 'cloud', 'cloud']), 15)).toBe('Piove fino alle 22. Prendi l’ombrello.');
    });
  });

  describe('When a grey day that follows the rain is promised dry', () => {
    it.each<[string, [Condition, number][], number, string]>([
      [
        'has an hour of rain',
        [
          ['cloud', 9],
          ['rain', 6],
          ['cloud', 19],
          ['rain', 1],
          ['cloud', 37],
        ],
        21,
        'Notte nuvolosa. Domani è grigio.',
      ],
      [
        'has the end of a rain in its morning',
        [
          ['cloud', 9],
          ['rain', 22],
          ['cloud', 41],
        ],
        21,
        'Piove fino a domani. Domani è grigio.',
      ],
      [
        'has already begun, with the rain still there',
        [
          ['cloud', 9],
          ['rain', 22],
          ['cloud', 41],
        ],
        24.5,
        'Piove fino alle 7. Oggi è grigio.',
      ],
      [
        'has the rain only before people are up',
        [
          ['cloud', 9],
          ['rain', 20],
          ['cloud', 43],
        ],
        21,
        'Piove fino alle 5. Domani grigio, ma non piove.',
      ],
      [
        'has some fog, which does not wet',
        [
          ['cloud', 9],
          ['rain', 6],
          ['cloud', 16],
          ['fog', 2],
          ['cloud', 39],
        ],
        21,
        'Notte nuvolosa. Domani grigio, ma non piove.',
      ],
    ])('Then one that %s is told as it is', (_case, spec, when, expected) => {
      expect.assertions(1);

      expect(saidAt(hoursOf(spec), daysOf(['rain', 'cloud', 'cloud']), when)).toBe(expected);
    });
  });

  describe('When something has just stopped', () => {
    it.each<[Condition, Condition, string]>([
      ['storm', 'clear', 'Temporale passato. Torna il sole.'],
      ['rain', 'cloud', 'Ha smesso di piovere. Ma resta grigio.'],
      ['shower', 'partly', 'Ha smesso di piovere. Torna il sole.'],
      ['snow', 'clear', 'Non nevica più. Attenzione a dove cammini.'],
      ['fog', 'cloud', 'La nebbia è passata. Ma resta grigio.'],
    ])('Then a %s followed by a %s sky is over for three hours', (condition, sky, expected) => {
      expect.assertions(2);

      const hours = hoursOf([
        ['cloud', 7],
        [condition, 2],
        [sky, 63],
      ]);
      const days = daysOf(['cloud', 'cloud', 'cloud']);

      expect(saidAt(hours, days, 9)).toBe(expected);
      expect(saidAt(hours, days, 12)).not.toBe(expected);
    });

    it('Then the sun of the hour it is has come back, even if it does not stay', () => {
      expect.assertions(1);

      const hours = hoursOf([
        ['cloud', 7],
        ['rain', 2],
        ['clear', 1],
        ['cloud', 62],
      ]);

      expect(saidAt(hours, daysOf(['cloud', 'cloud', 'cloud']), 9)).toBe('Ha smesso di piovere. Torna il sole.');
    });

    it.each<[string, [Condition, number][], number]>([
      [
        'the hour that has just gone',
        [
          ['cloud', 7],
          ['rain', 2],
          ['clear', 1],
          ['cloud', 62],
        ],
        10,
      ],
      [
        'the hours after the sunset',
        [
          ['cloud', 10],
          ['rain', 4],
          ['cloud', 3],
          ['clear', 55],
        ],
        15,
      ],
    ])('Then a clear sky of %s is not the sun that comes back', (_case, spec, when) => {
      expect.assertions(1);

      expect(saidAt(hoursOf(spec), daysOf(['cloud', 'cloud', 'cloud']), when)).toBe(
        'Ha smesso di piovere. Ma resta grigio.',
      );
    });

    it('Then in the evening it says how tomorrow is', () => {
      expect.assertions(1);

      const hours = hoursOf([
        ['cloud', 15],
        ['rain', 3],
        ['cloud', 54],
      ]);

      expect(saidAt(hours, daysOf(['rain', 'clear', 'cloud']), 18.5)).toBe(
        'Ha smesso di piovere. Domani torna il sole.',
      );
    });
  });

  describe('When nothing falls', () => {
    it.each<[string, [Condition, number][], number, string]>([
      [
        'a sun that goes',
        [
          ['clear', 13],
          ['cloud', 59],
        ],
        9,
        'Sole fino alle 13. Poi si copre.',
      ],
      [
        'a sun that comes',
        [
          ['cloud', 12],
          ['clear', 60],
        ],
        9,
        'Grigio fino alle 12. Poi esce il sole.',
      ],
      ['a sky with some clouds', [['partly', 72]], 9, 'Sole e qualche nuvola. Serve la giacca.'],
      ['a grey sky', [['cloud', 72]], 9, 'Grigio ma asciutto. Niente ombrello.'],
      [
        'a cloud of an hour',
        [
          ['clear', 11],
          ['cloud', 1],
          ['clear', 60],
        ],
        9,
        'Sole e qualche nuvola. Serve la giacca.',
      ],
      [
        'a sun of the last hour',
        [
          ['cloud', 16],
          ['clear', 56],
        ],
        9,
        'Grigio ma asciutto. Niente ombrello.',
      ],
      ['the last light', [['clear', 72]], 16, 'Esci adesso, il sole cala alle 16:45.'],
      ['a night of some clouds', [['partly', 72]], 19, 'Notte quasi serena. Domani sole e nuvole.'],
      ['a night of clouds', [['cloud', 72]], 19, 'Notte nuvolosa. Domani sole e nuvole.'],
    ])('Then %s is said', (_case, spec, when, expected) => {
      expect.assertions(1);

      expect(saidAt(hoursOf(spec), daysOf(['cloud', 'partly', 'cloud']), when)).toBe(expected);
    });

    it.each<[Condition, string]>([
      ['rain', 'Grigio ma asciutto. Stasera piove.'],
      ['drizzle', 'Grigio ma asciutto. Stasera due gocce.'],
      ['fog', 'Grigio ma asciutto. Niente ombrello.'],
    ])('Then a grey day that ends with some %s does not deny it', (evening, expected) => {
      expect.assertions(1);

      const hours = hoursOf([
        ['cloud', 20],
        [evening, 4],
        ['cloud', 48],
      ]);

      expect(saidAt(hours, daysOf(['cloud', 'cloud', 'cloud']), 7)).toBe(expected);
    });

    it.each<[string, [Condition, number][], number, string]>([
      [
        'open now and covered from then on',
        [
          ['clear', 20],
          ['cloud', 52],
        ],
        19,
        'Notte nuvolosa. Domani è grigio.',
      ],
      [
        'covered now and open from then on',
        [
          ['cloud', 22],
          ['clear', 50],
        ],
        21,
        'Cielo pulito stanotte. Domani è grigio.',
      ],
      [
        'open but for the hour that is passing',
        [
          ['clear', 24],
          ['cloud', 1],
          ['clear', 47],
        ],
        24.5,
        'Cielo pulito stanotte. Oggi è grigio.',
      ],
      [
        'half open and half with some clouds',
        [
          ['cloud', 19],
          ['clear', 4],
          ['partly', 49],
        ],
        19,
        'Notte quasi serena. Domani è grigio.',
      ],
    ])('Then a night %s is told as it is for most of it', (_case, spec, when, expected) => {
      expect.assertions(1);

      expect(saidAt(hoursOf(spec), daysOf(['cloud', 'cloud', 'cloud']), when)).toBe(expected);
    });

    it('Then the frost of the next evening is not the one of this night', () => {
      expect.assertions(2);

      const days = daysOf(['clear', 'clear', 'clear']);
      const hours = hoursOf([['clear', 72]], { temperature: 5 }).map((hour, index) =>
        index < 40 ? hour : { ...hour, temperature: -1 },
      );

      expect(saidAt(hours, days, 28)).toBe('Cielo pulito stanotte. Oggi ancora sole.');
      expect(saidAt(hours, days, 41)).toBe('Stanotte si gela. Domani ancora sole.');
    });

    it.each([
      [33, 'Stai all’ombra.'],
      [22, 'Oggi si sta fuori.'],
      [6, 'Serve la giacca.'],
      [-3, 'Copriti bene.'],
      [null, 'Oggi si sta fuori.'],
    ])('Then with a high of %s the advice is «%s»', (high, expected) => {
      expect.assertions(1);

      expect(saidAt(hoursOf([['clear', 72]]), daysOf(['clear', 'clear', 'clear'], { high }), 9)).toBe(
        `Sole fino alle 16:45. ${expected}`,
      );
    });

    it('Then a night that freezes is said, and one whose cold nobody knows is not', () => {
      expect.assertions(2);

      const days = daysOf(['clear', 'cloud', 'cloud']);

      expect(saidAt(hoursOf([['clear', 72]], { temperature: 0 }), days, 19)).toBe('Stanotte si gela. Domani è grigio.');
      expect(saidAt(hoursOf([['clear', 72]], { temperature: null }), days, 19)).toBe(
        'Cielo pulito stanotte. Domani è grigio.',
      );
    });

    it.each<[Condition, Condition, string]>([
      ['rain', 'cloud', 'Domani grigio, ma non piove.'],
      ['cloud', 'drizzle', 'Domani due gocce.'],
      ['cloud', 'rain', 'Domani piove.'],
      ['cloud', 'storm', 'Domani temporali.'],
      ['cloud', 'snow', 'Domani nevica.'],
      ['cloud', 'fog', 'Domani c’è nebbia.'],
      ['partly', 'clear', 'Domani ancora sole.'],
    ])('Then after a day of %s, one of %s is news', (today, tomorrow, expected) => {
      expect.assertions(1);

      expect(saidAt(hoursOf([['cloud', 72]]), daysOf([today, tomorrow]), 19)).toBe(`Notte nuvolosa. ${expected}`);
    });

    it('Then of a day the forecast does not reach nothing is promised', () => {
      expect.assertions(1);

      expect(saidAt(hoursOf([['cloud', 72]]), daysOf(['cloud']), 19)).toBe('Notte nuvolosa. Domani si vedrà.');
    });
  });

  describe('When the sun does not rise, or does not set', () => {
    it.each<['always' | 'never', Condition, string]>([
      ['never', 'clear', 'Oggi il sole non sorge. Ma il cielo è pulito.'],
      ['never', 'cloud', 'Oggi il sole non sorge. E ci sono le nuvole.'],
      ['always', 'partly', 'Oggi il sole non tramonta. E il cielo è pulito.'],
      ['always', 'cloud', 'Oggi il sole non tramonta. Ma ci sono le nuvole.'],
    ])('Then with the daylight «%s» and a %s sky it says so', (daylight, condition, expected) => {
      expect.assertions(1);

      const days = daysOf(['cloud', 'cloud', 'cloud'], { daylight, sunrise: null, sunset: null });

      expect(saidAt(hoursOf([[condition, 72]]), days, 12)).toBe(expected);
    });

    it('Then after a rain it says how the next day is, that until five in the morning is the one about to begin', () => {
      expect.assertions(2);

      const days = daysOf(['cloud', 'clear', 'cloud'], { daylight: 'never', sunrise: null, sunset: null });
      const hours = hoursOf([
        ['rain', 3],
        ['cloud', 69],
      ]);

      expect(saidAt(hours, days, 4)).toBe('Ha smesso di piovere. Oggi è grigio.');
      expect(saidAt(hours, days, 5)).toBe('Ha smesso di piovere. Domani torna il sole.');
    });
  });
});
