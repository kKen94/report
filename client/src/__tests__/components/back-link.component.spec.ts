import { Location } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { describe, expect, it, vi } from 'vitest';
import { openPage } from '../support/open-page';
import { find } from '../support/render';
import { sampleAnswer } from '../support/sample-report';

describe('Given the arrow of a page that a tile opens', () => {
  /**
   * Opens some pages in a row, the way a tap on a link does, and presses the arrow of the last.
   *
   * @param urls - the pages.
   * @returns how it went back: a step in the browser's history, or the day opened again.
   */
  const pressAfter = async (...urls: [string, ...string[]]): Promise<{ steps: number; opened: unknown[] }> => {
    const [first, ...others] = urls;
    const page = await openPage(first);
    const router = TestBed.inject(Router);
    for (const url of others) await router.navigateByUrl(url);
    await page.settle();
    const back = vi.spyOn(TestBed.inject(Location), 'back').mockReturnValue();
    const navigateByUrl = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    find(page.element(), '[data-automation=back]').click();
    return { steps: back.mock.calls.length, opened: navigateByUrl.mock.calls.flat() };
  };

  it('Then a page opened from the day goes a step back, to where the day was left', async () => {
    expect.assertions(1);

    await expect(pressAfter('/oggi', '/oggi/casa')).resolves.toEqual({ steps: 1, opened: [] });
  });

  it('Then the browser does not follow the link too, which would load the whole app again', async () => {
    expect.assertions(1);
    const page = await openPage('/oggi/casa');
    const press = new MouseEvent('click', { bubbles: true, cancelable: true });

    find(page.element(), '[data-automation=back]').dispatchEvent(press);

    expect(press.defaultPrevented).toBe(true);
  });

  it.each<[string, [string, ...string[]]]>([
    ['opened by itself', ['/oggi/casa']],
    ['opened from another one', ['/oggi', '/agenda', '/oggi/casa']],
  ])('Then a page %s opens the day', async (_case, urls) => {
    expect.assertions(1);

    await expect(pressAfter(...urls)).resolves.toEqual({ steps: 0, opened: ['/oggi'] });
  });

  it('Then after a step back of the browser it opens the day: what comes before is not known', async () => {
    expect.assertions(2);
    const page = await openPage('/oggi/casa');
    const router = TestBed.inject(Router);
    // The app's first navigation does it, which a page opened in a spec has not.
    router.setUpLocationChangeListener();
    await router.navigateByUrl('/oggi');
    const location = TestBed.inject(Location);
    location.back();
    await vi.waitUntil(() => router.url === '/oggi/casa');
    await page.settle();
    const back = vi.spyOn(location, 'back');

    find(page.element(), '[data-automation=back]').click();
    await vi.waitUntil(() => router.url === '/oggi');

    expect(back).not.toHaveBeenCalled();
    expect(router.url).toBe('/oggi');
  });

  it('Then the tile the page closes into is there already, while the first time it comes in with a movement', async () => {
    expect.assertions(2);
    const page = await openPage('/oggi');
    const router = TestBed.inject(Router);
    const isMoving = (): boolean =>
      find(page.element(), '[data-automation=house-tile]').classList.contains('animate-enter');
    router.setUpLocationChangeListener();
    await page.give(sampleAnswer());

    expect(isMoving()).toBe(true);

    await router.navigateByUrl('/oggi/casa');
    await page.settle();
    find(page.element(), '[data-automation=back]').click();
    await vi.waitUntil(() => router.url === '/oggi');
    await page.settle();

    expect(isMoving()).toBe(false);
  });

  it.each(['ctrlKey', 'metaKey', 'shiftKey', 'altKey'])(
    'Then a press with the %s is left to the browser',
    async key => {
      expect.assertions(2);
      const page = await openPage('/oggi/casa');
      const navigateByUrl = vi.spyOn(TestBed.inject(Router), 'navigateByUrl');
      const press = new MouseEvent('click', { bubbles: true, cancelable: true, [key]: true });
      // The page of a test goes nowhere: what is left to the browser stops here.
      document.addEventListener(
        'click',
        event => {
          expect(event.defaultPrevented).toBe(false);

          event.preventDefault();
        },
        { once: true },
      );

      find(page.element(), '[data-automation=back]').dispatchEvent(press);

      expect(navigateByUrl).not.toHaveBeenCalled();
    },
  );
});
