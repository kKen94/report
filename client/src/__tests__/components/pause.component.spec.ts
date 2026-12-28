import { describe, expect, it } from 'vitest';
import { CONSTANTS, PAUSES } from '@constants';
import { type OpenPage, openPage } from '../support/open-page';
import { textOf } from '../support/render';
import { sampleAnswer } from '../support/sample-report';

/**
 * @param page - the page.
 * @param selector - some of its parts.
 * @returns the text of each.
 */
function textsOf({ element }: OpenPage, selector: string): string[] {
  return [...element().querySelectorAll(selector)].map(part => textOf(part));
}

describe('Given a page that is not in use yet', () => {
  it.each([
    [CONSTANTS.PAGES.TRIPS, PAUSES.TRIPS, 'report-horizon'],
    [CONSTANTS.PAGES.MONEY, PAUSES.MONEY, 'report-columns'],
    [CONSTANTS.PAGES.HEALTH, PAUSES.HEALTH, 'report-rings'],
  ])('Then $label says why, what it waits for and what there will be, in its colour', async (link, pause, drawing) => {
    expect.assertions(6);
    const { words, why, awaited, promised } = pause;

    const page = await openPage(link.path);
    await page.give(sampleAnswer({ assistant: false }));

    expect(textsOf(page, '[data-automation=headline]')).toEqual([`${words.lead} ${words.rest}`]);
    expect(page.element().querySelectorAll(`report-hero ${drawing}`)).toHaveLength(1);
    expect(textsOf(page, 'report-pause h2')).toEqual(['Perché è in pausa', 'Cosa aspettiamo', 'Cosa ci troverai']);
    expect(textsOf(page, '[aria-labelledby=why] p')).toEqual([why]);
    expect(textsOf(page, 'report-pause li b')).toEqual([...awaited, ...promised].map(({ title }) => title));
    expect(document.body.style.getPropertyValue('--h')).toBe(String(link.hue));
  });
});
