import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { ThemeService, TintService } from '@services';
import { DUSK_TINT, NIGHT_TINT, YELLOW_TINT } from '../mocks/tint.mock';

describe('Given the colours of the page', () => {
  /** @returns what the stylesheet and the browser read of them. */
  const applied = (): unknown[] => {
    TestBed.tick();
    const { style } = document.body;
    const bars = [...document.querySelectorAll('meta[name=theme-color]')].map(bar => bar.getAttribute('content'));
    return [
      style.getPropertyValue('--h'),
      style.getPropertyValue('--c'),
      document.body.hasAttribute('data-night'),
      ...bars,
    ];
  };

  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset['theme'];
    document.body.removeAttribute('style');
    document.body.removeAttribute('data-night');
    document.head.innerHTML =
      '<meta name="theme-color" media="(prefers-color-scheme: light)" content="first">' +
      '<meta name="theme-color" media="(prefers-color-scheme: dark)" content="second">';
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  });

  it('Then they stay as index.html has them until a page says its own', () => {
    expect.assertions(1);
    TestBed.inject(TintService);

    expect(applied()).toEqual(['', '', false, 'first', 'second']);
  });

  it('Then they are on the page, and on the bar of the phone in each of its themes', () => {
    expect.assertions(2);
    const tint = TestBed.inject(TintService);

    tint.use(DUSK_TINT);

    expect(applied()).toEqual(['48', '0.7', false, 'oklch(93% 0.0238 48)', 'oklch(26.5% 0.0210 48)']);

    tint.use(NIGHT_TINT);

    expect(applied()).toEqual(['268', '1', true, 'oklch(26.5% 0.0300 268)', 'oklch(26.5% 0.0300 268)']);
  });

  it('Then a yellow page is lighter, on the page and on the bar, and the one after it is not', () => {
    expect.assertions(4);
    const tint = TestBed.inject(TintService);

    tint.use(YELLOW_TINT);

    expect(applied()).toEqual(['95', '1', false, 'oklch(95% 0.0580 95)', 'oklch(27.5% 0.0300 95)']);
    expect(document.body.dataset['bright']).toBe('');

    tint.use(DUSK_TINT);

    expect(applied()[3]).toBe('oklch(93% 0.0238 48)');
    expect(document.body.dataset['bright']).toBeUndefined();
  });

  it.each([
    ['light', 'oklch(93% 0.0238 48)'],
    ['dark', 'oklch(26.5% 0.0210 48)'],
  ] as const)('Then with the theme %s chosen the bar follows it, whatever the system', (mode, colour) => {
    expect.assertions(1);
    TestBed.inject(TintService).use(DUSK_TINT);

    TestBed.inject(ThemeService).select(mode);

    expect(applied().slice(3)).toEqual([colour, colour]);
  });
});
