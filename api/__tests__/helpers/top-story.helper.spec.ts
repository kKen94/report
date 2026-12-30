import { describe, expect, it } from 'vitest';
import { topStoryOf } from '../../src/helpers/top-story.helper.ts';
import { TITLES } from '../mocks/title.mock.ts';
import { storyOn } from '../support/sample-story.ts';

describe('Given the stories to read, and all the ones of the day', () => {
  const others = TITLES.map((title, index) => storyOn(`altro-${index}.example`, title));

  it('Then the top one is the one that most sites tell, each with its own words', () => {
    expect.assertions(1);
    const satellites = storyOn('orbita.example', 'Sei nuovi satelliti per la costellazione Vela');
    const meteorite = storyOn('valle.example', 'Nella valle cercano una meteorite');
    const stories = [
      ...others,
      satellites,
      storyOn('cielo.example', 'In orbita i satelliti della costellazione Vela'),
      meteorite,
      storyOn('cielo.example', 'Meteorite caduta nella valle, è caccia ai frammenti'),
      storyOn('notte.example', 'In tanti cercano la METEORITE della Valle'),
    ];

    expect(topStoryOf([...others, satellites, meteorite], stories)).toBe(meteorite);
  });

  it('Then of two that as many sites tell the top one is the first, on a day that has no others too', () => {
    expect.assertions(1);
    const pair = [
      storyOn('uno.example', 'Il ponte vecchio riapre domani'),
      storyOn('due.example', 'Domani riapre il Ponte Vecchio'),
    ];

    expect(topStoryOf(pair, pair)).toBe(pair[0]);
  });

  it('Then two words in common are enough, when the titles say little more', () => {
    expect.assertions(1);
    const dam = storyOn('uno.example', 'Riapre la diga vecchia');

    expect(topStoryOf([dam], [...others, dam, storyOn('due.example', 'Diga vecchia, ci siamo')])).toBe(dam);
  });

  it.each([
    ['the same site has written it twice', 'uno.example', 'Domani riapre il ponte vecchio'],
    ['they share one word', 'due.example', 'Un ponte tra due isole'],
    ['they share words that every title has', 'due.example', 'Come scegliere una lampada nuova'],
    ['what they share is numbers and short words', 'due.example', 'Il 2026 in 10 foto'],
    ['what they share is little of what each says', 'due.example', 'Domani riapre la mostra dei treni'],
  ])('Then when %s there is none', (_case, site, title) => {
    expect.assertions(1);
    const one = storyOn('uno.example', 'Come il ponte vecchio riapre domani: 10 foto del 2026 e una lampada accesa');

    expect(topStoryOf([one], [...others, one, storyOn(site, title)])).toBeUndefined();
  });

  it('Then without stories there is none', () => {
    expect.assertions(1);

    expect(topStoryOf([], [])).toBeUndefined();
  });
});
