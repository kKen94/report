import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CONSTANTS } from '@constants';
import { headerColorOf } from '@helpers';
import { PAGE_FILE, STYLES_FILE } from '../support/paths';

describe('Given the colour of the header, for the bar of the phone', () => {
  it.each([
    ['a page by day', { hue: 250, chroma: 1, night: false }, false, 'oklch(93% 0.0340 250)'],
    ['the same in the dark theme', { hue: 250, chroma: 1, night: false }, true, 'oklch(26.5% 0.0300 250)'],
    ['a night, dark in both themes', { hue: 268, chroma: 1, night: true }, false, 'oklch(26.5% 0.0300 268)'],
    ['a grey sky', { hue: 250, chroma: 0.7, night: false }, false, 'oklch(93% 0.0238 250)'],
    ['a yellow page', { hue: 95, chroma: 1, night: false, isBright: true }, false, 'oklch(95% 0.0580 95)'],
  ])('Then %s has its own', (_case, tint, isDark, colour) => {
    expect.assertions(1);

    expect(headerColorOf(tint, isDark)).toBe(colour);
  });

  it('Then its numbers are the ones of --ground in styles.css, first the usual ones and then the yellow ones', () => {
    expect.assertions(1);

    const grounds = readFileSync(STYLES_FILE, 'utf8').matchAll(
      /--ground: light-dark\(oklch\(([\d.]+)% calc\(([\d.]+) .*?oklch\(([\d.]+)% calc\(([\d.]+) /g,
    );

    expect([...grounds].map(ground => ground.slice(1).map(Number))).toEqual(
      [CONSTANTS.GROUND, CONSTANTS.BRIGHT_GROUND].map(({ light, dark }) => [
        light.lightness,
        light.colour,
        dark.lightness,
        dark.colour,
      ]),
    );
  });

  it('Then index.html starts with the ones of the first page', () => {
    expect.assertions(1);
    const tint = { hue: CONSTANTS.NAV_LINKS[0]?.hue ?? 0, chroma: 1, night: false };

    const page = new DOMParser().parseFromString(readFileSync(PAGE_FILE, 'utf8'), 'text/html');
    const bars = [...page.querySelectorAll('meta[name=theme-color]')];

    expect(bars.map(bar => bar.getAttribute('content'))).toEqual([
      headerColorOf(tint, false),
      headerColorOf(tint, true),
    ]);
  });
});
