import { describe, expect, it } from 'vitest';
import type { InfoRow, WeatherAnswer, WeatherHour } from '@models';
import { factsOf, lightOf } from '../../app/helpers/weather-facts.helper';
import { ROME } from '../mocks/place.mock';
import { atHourOf, sampleReport } from '../support/sample-report';
import { measuredDay, weatherOf } from '../support/sample-weather';

/**
 * @param hours - the hours of a day.
 * @param id - a fact.
 * @returns the fact, with ordinary spaces; nothing when it is not there.
 */
function factOf(hours: readonly WeatherHour[], id: string): Omit<InfoRow, 'id'> | undefined {
  const fact = factsOf(hours, 'always', ROME).find(each => each.id === id);
  return (
    fact && {
      icon: fact.icon,
      title: fact.title.replaceAll('\u00a0', ' '),
      detail: fact.detail.replaceAll('\u00a0', ' '),
    }
  );
}

/**
 * Makes a day with something that falls in it.
 *
 * @param change - what an hour has while it falls.
 * @param spells - from which hour to which.
 * @returns the hours of the day.
 */
function dayWith(
  change: Partial<WeatherAnswer['hours'][number]>,
  ...spells: readonly (readonly [number, number])[]
): WeatherHour[] {
  return measuredDay(hour => (spells.some(([from, to]) => hour >= from && hour < to) ? change : {}));
}

describe('Given what there is to know of a day of weather', () => {
  const sun = { rise: atHourOf(7 + 50 / 60), set: atHourOf(16 + 40 / 60), twilight: 30 * 60_000 };

  it('Then there is what falls, the wind, how it feels, the air, the rays and the light', () => {
    expect.assertions(1);

    const facts = factsOf(measuredDay(), sun, ROME);

    expect(facts.map(({ icon, title, detail }) => `${icon} | ${title} | ${detail}`.replaceAll('\u00a0', ' '))).toEqual([
      'umbrella | Niente pioggia | resta asciutto',
      'wind | Fino a 12 km/h | da nord-ovest, raffiche a 25',
      'thermometer | Da 3° a 3° | come si sentono fuori',
      'droplet | Umidità 70% | aria umida',
      'sun | UV 1 | raggi bassi',
      'horizon | 8 ore e 50 | di luce, dalle 7:50 alle 16:40',
    ]);
  });

  it('Then of one kept by an older release there is what it has', () => {
    expect.assertions(1);
    const hours = weatherOf(sampleReport())
      .hours.slice(0, 24)
      .map(({ from, condition }) => ({ from, condition }) as WeatherHour);

    expect(factsOf(hours, sun, ROME).map(({ id }) => id)).toEqual(['dry', 'light']);
  });

  it('Then of one the forecast has no hours of there is nothing', () => {
    expect.assertions(1);

    expect(factsOf([], sun, ROME)).toEqual([]);
  });

  describe('When something falls', () => {
    it.each<[string, WeatherHour[], string, Omit<InfoRow, 'id'>]>([
      [
        'rain in the afternoon',
        dayWith({ condition: 'rain', rain: 1.2 }, [14, 18]),
        'rain',
        { icon: 'rain', title: '4,8 mm', detail: 'di pioggia, dalle 14 alle 18' },
      ],
      [
        'rain just after midnight',
        dayWith({ condition: 'drizzle', rain: 0.4 }, [0, 1]),
        'rain',
        { icon: 'rain', title: '0,4 mm', detail: 'di pioggia, da mezzanotte all’una' },
      ],
      [
        'rain with some hours without it',
        dayWith({ condition: 'shower', rain: 0.5 }, [9, 11], [14, 16]),
        'rain',
        { icon: 'rain', title: '2 mm', detail: 'di pioggia, a tratti, dalle 9 alle 16' },
      ],
      [
        'rain from midnight to midnight',
        dayWith({ condition: 'rain', rain: 1 }, [0, 24]),
        'rain',
        { icon: 'rain', title: '24 mm', detail: 'di pioggia, tutto il giorno' },
      ],
      [
        'a storm',
        dayWith({ condition: 'storm', rain: 6 }, [15, 17]),
        'rain',
        { icon: 'storm', title: '12 mm', detail: 'di pioggia, dalle 15 alle 17, con temporali' },
      ],
      [
        'a storm in the middle of the rain',
        measuredDay(hour => (hour < 14 || hour > 16 ? {} : { condition: hour === 15 ? 'storm' : 'rain', rain: 2 })),
        'rain',
        { icon: 'storm', title: '6 mm', detail: 'di pioggia, dalle 14 alle 17, con temporali' },
      ],
      [
        'snow',
        dayWith({ condition: 'snow', snow: 1.1 }, [20, 24]),
        'snow',
        { icon: 'snow', title: '4,4 cm', detail: 'di neve, dalle 20 a mezzanotte' },
      ],
      [
        'fewer drops than can be measured',
        dayWith({ condition: 'drizzle', rain: 0.04 }, [8, 9]),
        'rain',
        { icon: 'rain', title: 'Pioggia', detail: 'dalle 8 alle 9' },
      ],
      [
        'the least that can be measured',
        dayWith({ condition: 'drizzle', rain: 0.1 }, [8, 9]),
        'rain',
        { icon: 'rain', title: '0,1 mm', detail: 'di pioggia, dalle 8 alle 9' },
      ],
      [
        'rain nobody knows how much of',
        dayWith({ condition: 'rain', rain: undefined }, [8, 10]),
        'rain',
        { icon: 'rain', title: 'Pioggia', detail: 'dalle 8 alle 10' },
      ],
    ])('Then with %s it says how much and when', (_case, hours, id, expected) => {
      expect.assertions(1);

      expect(factOf(hours, id)).toEqual(expected);
    });

    it('Then the snow comes before the rain, and nothing says that it stays dry', () => {
      expect.assertions(1);
      const hours = measuredDay(hour => ({ condition: hour < 6 ? 'snow' : 'rain', snow: 1, rain: 1 }));

      expect(factsOf(hours, 'always', ROME).map(({ id }) => id)).toEqual([
        'snow',
        'rain',
        'wind',
        'feels',
        'damp',
        'rays',
        'light',
      ]);
    });

    it.each([
      [19, 'resta asciutto'],
      [20, 'probabilità fino al 20%'],
      [undefined, 'resta asciutto'],
    ])('Then when nothing does, with a chance of %s it says %s', (chance, detail) => {
      expect.assertions(1);

      expect(
        factOf(
          measuredDay(hour => ({ chance: hour === 15 ? chance : undefined })),
          'dry',
        ),
      ).toEqual({
        icon: 'umbrella',
        title: 'Niente pioggia',
        detail,
      });
    });
  });

  it.each([
    ['from where it blows when it is the strongest', { wind: 38, windFrom: 0, gusts: 74 }, 'da nord, raffiche a 74'],
    ['without a direction', { wind: 38, windFrom: undefined, gusts: 74 }, 'raffiche a 74'],
    ['without gusts stronger than it', { wind: 38, windFrom: 90, gusts: 38 }, 'da est'],
    ['with nothing else', { wind: 38, windFrom: undefined, gusts: undefined }, ''],
  ])('Then the wind is said %s', (_case, change, detail) => {
    expect.assertions(1);
    const hours = measuredDay(hour => (hour === 13 ? change : { gusts: undefined }));

    expect(factOf(hours, 'wind')).toEqual({ icon: 'wind', title: 'Fino a 38 km/h', detail });
  });

  it('Then an hour whose wind nobody knows does not count', () => {
    expect.assertions(2);

    expect(
      factOf(
        measuredDay(hour => ({ wind: hour < 20 ? undefined : 9 })),
        'wind',
      )?.title,
    ).toBe('Fino a 9 km/h');
    expect(
      factOf(
        measuredDay(() => ({ wind: undefined })),
        'wind',
      ),
    ).toBeUndefined();
  });

  it('Then the rest is of the hours that say it: the ends of how it feels, the middle of the air, the top of the rays', () => {
    expect.assertions(3);
    const some = <T>(hour: number, first: T, second: T): T | undefined => {
      if (hour === 8) return first;
      return hour === 14 ? second : undefined;
    };
    const hours = measuredDay(hour => ({
      feels: some(hour, -2, 5),
      humidity: some(hour, 90, 60),
      uv: some(hour, 1, 6),
    }));

    expect(factOf(hours, 'feels')?.title).toBe('Da −2° a 5°');
    expect(factOf(hours, 'damp')).toEqual({ icon: 'droplet', title: 'Umidità 75%', detail: 'aria umida' });
    expect(factOf(hours, 'rays')).toEqual({ icon: 'sun', title: 'UV 6', detail: 'raggi alti' });
  });
});

describe('Given the light of a day', () => {
  it.each([
    ['always', 'Sempre giorno', 'il sole non cala'],
    ['never', 'Sempre notte', 'il sole non sorge'],
  ] as const)('Then where the sun is %s up it says so', (sun, title, detail) => {
    expect.assertions(1);

    expect(lightOf(sun, ROME)).toEqual({ title, detail });
  });
});
