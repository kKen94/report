import { describe, expect, it } from 'vitest';
import { CaptionComponent } from '@components';
import { render, textOf } from '../support/render';

describe('Given the line over the words of a card', () => {
  it.each([
    ['a day and a place', ['Lunedì 28 dicembre', 'Borgo'], 'Lunedì 28 dicembre, Borgo'],
    ['a place', ['Borgo'], 'Borgo'],
  ])('Then with %s it says what they are about', (_case, title, words) => {
    expect.assertions(1);

    const element = render(CaptionComponent, { title, highLow: undefined }).nativeElement as HTMLElement;

    expect([...element.children].map(textOf)).toEqual([words]);
  });

  it('Then the temperatures of the day are at its end, in whole words for who does not see them', () => {
    expect.assertions(2);

    const element = render(CaptionComponent, { title: ['Borgo'], highLow: { high: '7°', low: '−2°' } })
      .nativeElement as HTMLElement;
    // Read as it is written, with its own spaces: a word stuck to its number has to be seen here.
    const pairWithout = (selector: string): (string | null)[] => {
      const copy = element.lastElementChild?.cloneNode(true) as HTMLElement;
      copy.querySelectorAll(selector).forEach(part => part.remove());
      return [...copy.children].map(({ textContent }) => textContent);
    };

    expect(pairWithout('.sr-only')).toEqual(['max 7°', 'min −2°']);
    expect(pairWithout('[aria-hidden]')).toEqual(['massima 7°', 'minima −2°']);
  });
});
