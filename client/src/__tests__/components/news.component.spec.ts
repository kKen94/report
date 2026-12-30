import type { TestRequest } from '@angular/common/http/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { CONSTANTS } from '@constants';
import { BRIDGE, NEWS } from '../mocks/news.mock';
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

/**
 * @param page - the page.
 * @returns whether each story on it is saved, as its button says.
 */
function marksOf({ element }: OpenPage): (string | null)[] {
  return [...element().querySelectorAll('[data-automation=save]')].map(mark => mark.getAttribute('aria-pressed'));
}

/**
 * Presses a button of the page.
 *
 * @param page - the page.
 * @param selector - the button's selector.
 */
async function press({ element, settle }: OpenPage, selector: string): Promise<void> {
  find(element(), selector).click();
  await settle();
}

/**
 * Answers for the api.
 *
 * @param page - the page.
 * @param url - what it has asked for.
 * @param body - the answer.
 * @returns what was asked.
 */
async function answer({ http, settle }: OpenPage, url: string, body: object): Promise<TestRequest> {
  const asked = http.expectOne(url);
  asked.flush(body);
  await settle();
  return asked;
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
      'Cinema, giovedì I manifesti del muto in mostra',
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

  it('Then the one the page of the day led to is open already, and so it has been read', async () => {
    expect.assertions(3);
    const page = await openPage('/notizie#libro');

    await page.give(sampleAnswer({ news: NEWS }));
    const stories = [...page.element().querySelectorAll('details')];

    expect(stories.map(({ open }) => open)).toEqual([false, true, false]);

    // The browser says that it has opened, as when a finger opens it.
    stories[1]?.dispatchEvent(new Event('toggle'));
    await page.settle();

    expect(textsOf(page, 'report-hero p')).toEqual(['Ne restano due, un minuto.']);
    expect(localStorage.getItem(CONSTANTS.READ_STORAGE_KEY)).toContain('libro');
  });

  it('Then without an assistant it says how they are chosen', async () => {
    expect.assertions(2);
    const page = await openPage('/notizie');

    await page.give(sampleAnswer({ news: { ...NEWS, stories: NEWS.stories.slice(1) }, assistant: false }));

    expect(textsOf(page, 'h2')).toEqual(['Oggi', 'Come le scelgo']);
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
    expect(textsOf(page, 'h2')).toEqual(['Oggi']);
    expect(textsOf(page, '[data-automation=stories] li')).toEqual([CONSTANTS.NEWS.NOTHING_WHY]);
  });

  describe('When the person goes to a day gone by', () => {
    it('Then its stories are asked for, and are there once they arrive', async () => {
      expect.assertions(6);
      const page = await openPage('/notizie');
      await page.give(sampleAnswer({ news: NEWS }));

      await press(page, '[data-automation="2026-12-27"]');

      // Not the ones of today under the name of yesterday.
      expect([textsOf(page, 'h2'), textsOf(page, '[role=status]'), textsOf(page, 'summary')]).toEqual([
        ['Ieri'],
        ['Un attimo…'],
        [],
      ]);
      expect(textsOf(page, '[aria-pressed=true] > .sr-only')).toEqual(['domenica 27 dicembre']);

      const { request } = await answer(page, '/api/news/2026-12-27', { stories: [BRIDGE] });

      expect(request.method).toBe('GET');
      expect(textsOf(page, 'summary')).toEqual(['Case e città Il ponte pedonale apre a marzo']);
      expect(textsOf(page, '[role=status]')).toEqual([]);
      expect(textsOf(page, '.headline')).toEqual(['Tre notizie, un minuto.']);
    });

    it('Then the last day of the row leads back to the stories of the report, without asking', async () => {
      expect.assertions(3);
      const page = await openPage('/notizie');
      await page.give(sampleAnswer({ news: NEWS }));
      await press(page, '[data-automation="2026-12-27"]');
      await answer(page, '/api/news/2026-12-27', { stories: [BRIDGE] });

      await press(page, `[data-automation="${NEWS.day}"]`);

      expect(textsOf(page, 'h2')).toEqual(['Oggi']);
      expect(textsOf(page, 'summary')).toHaveLength(3);
      expect(page.http.match(() => true)).toEqual([]);
    });

    it('Then when they do not arrive it says why, and tries again when asked', async () => {
      expect.assertions(3);
      const page = await openPage('/notizie');
      await page.give(sampleAnswer({ news: NEWS }));
      await press(page, '[data-automation="2026-12-24"]');

      page.http.expectOne('/api/news/2026-12-24').error(new ProgressEvent('error'));
      await page.settle();

      expect(textsOf(page, 'report-load-problem h2, report-load-problem p')[0]).toContain('Non arrivo al server');
      expect(textsOf(page, 'summary')).toEqual([]);

      await press(page, '[data-automation=retry]');
      await answer(page, '/api/news/2026-12-24', { stories: [BRIDGE] });

      expect(textsOf(page, 'summary')).toEqual(['Case e città Il ponte pedonale apre a marzo']);
    });
  });

  describe('When the person saves a story', () => {
    it('Then its mark says so at once, the count too, and the api is told', async () => {
      expect.assertions(5);
      const page = await openPage('/notizie');
      await page.give(sampleAnswer({ news: NEWS }));

      expect([marksOf(page), textsOf(page, '[data-automation=saved]')]).toEqual([
        ['false', 'false', 'false'],
        ['Salvate'],
      ]);
      expect(find(page.element(), '[data-automation=save]').getAttribute('aria-label')).toBe(
        'Salva: Torna in sala «Il faro»',
      );

      await press(page, '[data-automation=save]');

      expect([marksOf(page), textsOf(page, '[data-automation=saved]')]).toEqual([
        ['true', 'false', 'false'],
        ['Salvate 1'],
      ]);

      const { request } = await answer(page, '/api/stories/film', { savedStories: ['film'] });

      expect([request.method, request.body]).toEqual(['PATCH', { saved: true }]);
      // Saving is not reading.
      expect(textsOf(page, '.headline')).toEqual(['Tre notizie, un minuto.']);
    });

    it('Then the saved ones are together, and one taken off by mistake can be put back', async () => {
      expect.assertions(7);
      const page = await openPage('/notizie');
      await page.give(sampleAnswer({ news: NEWS, savedStories: ['ponte'] }));

      await press(page, '[data-automation=saved]');
      await answer(page, '/api/stories/saved', { stories: [BRIDGE] });

      expect([textsOf(page, 'h2'), textsOf(page, '[data-automation=gathered]')]).toEqual([
        ['Salvate'],
        [CONSTANTS.NEWS.SAVED_NOTE],
      ]);
      expect(textsOf(page, 'summary')).toEqual(['Case e città, sabato Il ponte pedonale apre a marzo']);
      expect(find(page.element(), '[data-automation=saved]').getAttribute('aria-pressed')).toBe('true');

      await press(page, '[data-automation=save]');
      await answer(page, '/api/stories/ponte', { savedStories: [] });

      expect([marksOf(page), textsOf(page, '[data-automation=saved]')]).toEqual([['false'], ['Salvate']]);

      await press(page, '[data-automation=save]');
      const { request } = await answer(page, '/api/stories/ponte', { savedStories: ['ponte'] });

      expect(request.body).toEqual({ saved: true });
      expect(marksOf(page)).toEqual(['true']);

      // The same button leads back.
      await press(page, '[data-automation=saved]');

      expect(textsOf(page, 'h2')).toEqual(['Oggi']);
    });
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
