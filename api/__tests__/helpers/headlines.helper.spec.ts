import { describe, expect, it } from 'vitest';
import { headlinesOf } from '@helpers';
import type { Condition, WeatherDay, WeatherHour } from '@models';
import { MIDNIGHT } from '../mocks/day.mock.ts';
import { ROME } from '../mocks/place.mock.ts';
import { at, daysOf, hoursOf } from '../support/sample-weather.ts';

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
      ['to the next morning', 34, 14, 'Piove fino a domani. Prendi l’ombrello.'],
      ['for more than a day', 60, 14, 'Piove fino a domani. Prendi l’ombrello.'],
    ])('Then a rain that goes on %s is said as a person would', (_case, end, when, expected) => {
      expect.assertions(1);

      const hours = hoursOf([
        ['cloud', 12],
        ['rain', end - 12],
        ['cloud', 72],
      ]);

      expect(saidAt(hours, daysOf(['cloud', 'cloud', 'cloud']), when)).toBe(expected);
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
      ['drizzle', 'snow', 'Neve dalle 17. Intanto piove.'],
      ['fog', 'storm', 'Temporale alle 17. Intanto c’è nebbia.'],
    ])('Then in a %s, a %s that comes the same day is said first', (now, later, expected) => {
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
      ['storm', 17, 2, 'Temporale alle 17. Rientra prima.'],
      ['storm', 21, 1, 'Temporale alle 21. Rientra prima.'],
      ['snow', 13, 5, 'Neve dalle 13. Parti mezz’ora prima.'],
      ['snow', 21, 5, 'Neve dalle 21. Rientra prima.'],
      ['rain', 14, 4, 'Esci prima delle 14, poi piove.'],
      ['rain', 14, 3, 'Piove dalle 14 alle 17. Esci prima o aspetta.'],
      ['shower', 11, 2, 'Due gocce alle 11. Durano poco.'],
      ['drizzle', 11, 3, 'Due gocce alle 11. Basta il cappuccio.'],
      ['fog', 9, 2, 'Nebbia dalle 9. Se guidi, vai piano.'],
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
        'Temporale alle 2. Intanto piove.',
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
  });
});
