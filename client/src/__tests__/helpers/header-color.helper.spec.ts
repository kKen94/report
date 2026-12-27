import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CONSTANTS } from '@constants';
import { headerColorOf } from '@helpers';

const STYLES = readFileSync(resolve(import.meta.dirname, '../../styles.css'), 'utf8');
const PAGE = readFileSync(resolve(import.meta.dirname, '../../index.html'), 'utf8');

describe('Given the colour of the header, for the bar of the phone', () => {
  it.each([
    ['a page by day', { hue: 250, chroma: 1, night: false }, false, 'oklch(93% 0.0340 250)'],
    ['the same in the dark theme', { hue: 250, chroma: 1, night: false }, true, 'oklch(26.5% 0.0300 250)'],
    ['a night, dark in both themes', { hue: 268, chroma: 1, night: true }, false, 'oklch(26.5% 0.0300 268)'],
    ['a grey sky', { hue: 250, chroma: 0.7, night: false }, false, 'oklch(93% 0.0238 250)'],
  ])('Then %s has its own', (_case, tint, isDark, colour) => {
    expect.assertions(1);

    expect(headerColorOf(tint, isDark)).toBe(colour);
  });

  it('Then its numbers are the ones of --ground in styles.css', () => {
    expect.assertions(1);

    const ground = /--ground: light-dark\(oklch\(([\d.]+)% calc\(([\d.]+) .*?oklch\(([\d.]+)% calc\(([\d.]+) /.exec(
      STYLES,
    );

    const { light, dark } = CONSTANTS.GROUND;

    expect(ground?.slice(1).map(Number)).toEqual([light.lightness, light.colour, dark.lightness, dark.colour]);
  });

  it('Then index.html starts with the ones of the first page', () => {
    expect.assertions(1);
    const tint = { hue: CONSTANTS.NAV_LINKS[0]?.hue ?? 0, chroma: 1, night: false };

    const bars = [...new DOMParser().parseFromString(PAGE, 'text/html').querySelectorAll('meta[name=theme-color]')];

    expect(bars.map(bar => bar.getAttribute('content'))).toEqual([
      headerColorOf(tint, false),
      headerColorOf(tint, true),
    ]);
  });
});
