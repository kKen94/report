import { afterEach, describe, expect, it } from 'vitest';
import { CONSTANTS } from '@constants';
import { NEWS } from '../mocks/news.mock';
import { type OpenPage, openPage } from '../support/open-page';
import { find, textOf } from '../support/render';
import { sampleAnswer } from '../support/sample-report';

/**
 * @param page - the page.
 * @param selector - some of its parts.
 * @returns the text of each.
 */
function textsOf({ element }: OpenPage, selector: string): string[] {
  return [...element().querySelectorAll(selector)].map(part => textOf(part).replaceAll('\u00a0', ' '));
}

describe('Given the page of the news', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('Then until the report arrives it says so, in its own colour', async () => {
    expect.assertions(3);

    const page = await openPage('/notizie');

    expect(textsOf(page, 'p')).toEqual(['Un attimo…']);
    expect(document.body.style.getPropertyValue('--h')).toBe(String(CONSTANTS.PAGES.NEWS.hue));
    expect(document.body.dataset['bright']).toBe('');
  });

  it('Then each story has its topic and its title, and opens on what it says, and where to read it', async () => {
    expect.assertions(4);
    const page = await openPage('/notizie');

    await page.give(sampleAnswer({ news: NEWS }));

    expect(textsOf(page, 'report-hero p')).toEqual(['Tre notizie, un minuto.']);
    expect(textsOf(page, 'summary')).toEqual([
      'Cinema Torna in sala «Il faro»',
      'Libri Un inedito nel cassetto',
      'Cinema I manifesti del muto in mostra',
    ]);
    // What the site or the assistant did not say is left out.
    expect(textsOf(page, 'summary + div')).toEqual([
      'Il film del 1962 torna restaurato, da giovedì in quaranta sale. ' +
        'Perché la vedi: ti piacciono i film restaurati Leggi su cinema.example',
      'Un romanzo mai uscito, trovato in una scatola dopo un trasloco. Leggi su libri.example',
      'Leggi su cinema.example',
    ]);

    const link = find(page.element(), '[data-automation=read-on]');

    // The site does not learn from where it was opened.
    expect([link.getAttribute('href'), link.getAttribute('target'), link.getAttribute('rel')]).toEqual([
      'https://cinema.example/il-faro',
      '_blank',
      'noreferrer',
    ]);
  });

  it('Then a story has been read once it is open, on the page and in its drawing, and stays so', async () => {
    expect.assertions(6);
    const page = await openPage('/notizie');
    await page.give(sampleAnswer({ news: NEWS }));
    const story = find(page.element(), 'details') as HTMLDetailsElement;

    story.open = true;
    await page.settle();

    // Another release waits until it is closed: starting again would close it under the eyes of who reads.
    expect(page.element().querySelector(CONSTANTS.BUSY_WITH)).toBe(story);
    expect(textsOf(page, 'report-hero p')).toEqual(['Ne restano due, un minuto.']);
    expect(textsOf(page, 'summary')[0]).toBe('Cinema Torna in sala «Il faro» , letta');
    expect(page.element().querySelectorAll('report-paper .fill-ink')).toHaveLength(1);

    story.open = false;
    await page.settle();

    expect(page.element().querySelector(CONSTANTS.BUSY_WITH)).toBeNull();
    expect(textsOf(page, 'report-hero p')).toEqual(['Ne restano due, un minuto.']);
  });

  it('Then closing one that was open does not read it', async () => {
    expect.assertions(1);
    const page = await openPage('/notizie');
    await page.give(sampleAnswer({ news: NEWS }));

    find(page.element(), 'details').dispatchEvent(new Event('toggle'));
    await page.settle();

    expect(textsOf(page, 'report-hero p')).toEqual(['Tre notizie, un minuto.']);
  });

  it('Then without an assistant it says how they are chosen', async () => {
    expect.assertions(2);
    const page = await openPage('/notizie');

    await page.give(sampleAnswer({ news: { ...NEWS, stories: NEWS.stories.slice(1) }, assistant: false }));

    expect(textsOf(page, 'section > h2')).toEqual(['Dai tuoi siti', 'Come le scelgo']);
    expect(textsOf(page, '[aria-labelledby=rule] p')).toEqual([CONSTANTS.NEWS.RULE]);
  });

  it('Then without sites it says how to connect them', async () => {
    expect.assertions(3);
    const page = await openPage('/notizie');

    await page.give(sampleAnswer());

    expect(textsOf(page, '.headline')).toEqual(['Nessun sito collegato. Dimmi quali leggi.']);
    expect(textsOf(page, 'h2')).toEqual(['Come si collegano']);
    expect(textsOf(page, 'code')).toEqual(['news']);
  });

  it('Then with nothing new it says why, and when there may be something', async () => {
    expect.assertions(3);
    const page = await openPage('/notizie');

    await page.give(sampleAnswer({ news: { ...NEWS, stories: [] } }));

    expect(textsOf(page, '.headline')).toEqual(['Niente di nuovo. Ci vediamo domattina.']);
    expect(textsOf(page, 'h2')).toEqual(['Perché è vuota']);
    expect(textsOf(page, '[aria-labelledby=empty] p')).toEqual([CONSTANTS.NEWS.NOTHING_WHY]);
  });

  it('Then when the report does not arrive it says why, and tries again when asked', async () => {
    expect.assertions(3);
    const page = await openPage('/notizie');

    await page.lose();

    expect(textsOf(page, '.headline')).toEqual(['Qui è tutto vuoto, per ora.']);

    find(page.element(), '[data-automation=retry]').click();
    await page.settle();
    page.http.expectOne('/api/report').flush(sampleAnswer({ news: NEWS }));
    await page.settle();

    expect(textsOf(page, '.headline')).toEqual(['Tre notizie, un minuto.']);
    expect(page.element().querySelector('report-load-problem')).toBeNull();
  });
});
