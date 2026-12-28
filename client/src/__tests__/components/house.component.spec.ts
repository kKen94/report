import { afterEach, describe, expect, it } from 'vitest';
import { CONSTANTS } from '@constants';
import { HOUSE } from '../mocks/house.mock';
import { BOOK, BOOTS } from '../mocks/parcel.mock';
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

describe('Given the page of the services at home', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('Then until the report arrives it says so, in its own colour', async () => {
    expect.assertions(4);

    const page = await openPage('/oggi/casa');

    expect(textsOf(page, 'p')).toEqual(['Un attimo…']);
    expect(document.body.style.getPropertyValue('--h')).toBe(String(CONSTANTS.PAGES.HOUSE.hue));
    expect(document.body.style.getPropertyValue('--c')).toBe('1');
    expect(document.body.dataset['night']).toBeUndefined();
  });

  it('Then it says what is down, with a window for each group, and leads to who watches them', async () => {
    expect.assertions(6);
    const page = await openPage('/oggi/casa');

    await page.give(sampleAnswer({ house: HOUSE }));

    expect(textsOf(page, 'report-hero p')).toEqual([
      'Un guasto: Foto. Il resto funziona.',
      '2 luci su 3 una finestra per servizio',
    ]);
    expect(page.element().querySelectorAll('report-facade .fill-lit')).toHaveLength(2);
    expect(page.element().querySelectorAll('report-facade .fill-unlit')).toHaveLength(1);
    expect(textsOf(page, '[aria-labelledby=services] :is(h2, p, li)')).toEqual([
      'Servizi',
      'Aggiornato alle 9:58',
      'Musica Tutto a posto',
      'Luci In manutenzione',
      'Foto Album non risponde da 42 minuti',
    ]);
    expect(
      [...page.element().querySelectorAll('li > span:first-child')].map(({ className }) =>
        className.split(' ').findLast(name => name.startsWith('bg-')),
      ),
    ).toEqual(['bg-lit', 'bg-lit', 'bg-unlit']);

    const link = find(page.element(), '[data-automation=status-page]');

    // The page of another site does not learn from where it was opened.
    expect([link.getAttribute('href'), link.getAttribute('target'), link.getAttribute('rel')]).toEqual([
      HOUSE.address,
      '_blank',
      'noreferrer',
    ]);
  });

  it('Then without a status page it says how to connect one', async () => {
    expect.assertions(3);
    const page = await openPage('/oggi/casa');

    await page.give(sampleAnswer());

    expect(textsOf(page, 'h2')).toEqual(['Pacchi', 'Collega i servizi']);
    expect(textsOf(page, 'code')).toEqual(['REPORT_STATUS_PAGE_URL']);
    expect(page.element().querySelector('[data-automation=status-page]')).toBeNull();
  });

  it('Then a parcel has its road, and is ticked when it has arrived', async () => {
    expect.assertions(5);
    const page = await openPage('/oggi/casa');
    await page.give(sampleAnswer({ parcels: [BOOTS, BOOK] }));

    expect(textsOf(page, '[aria-labelledby=parcels] :is(h2, p, li)')).toEqual([
      'Pacchi',
      'Spunta quelli arrivati',
      'Scarponi In consegna. Arriva oggi, tra le 10 e le 13. Corriere Lento, BOOTS1',
      'Un libro In viaggio',
    ]);
    expect(
      [...page.element().querySelectorAll('[aria-labelledby=parcels] li')].map(row => [
        row.querySelectorAll('.bg-strong').length,
        row.querySelectorAll('.bg-shape').length,
      ]),
    ).toEqual([
      [3, 1],
      [2, 2],
    ]);
    expect(page.element().querySelectorAll('report-facade g')).toHaveLength(1);

    find(page.element(), '[data-automation=tick]').click();
    await page.settle();
    const { request } = page.http.expectOne('/api/parcels/1');

    expect([request.method, request.body]).toEqual(['PATCH', { arrived: true }]);
    expect(textsOf(page, '[aria-labelledby=parcels] li')).toEqual(['Scarponi Arrivato', 'Un libro In viaggio']);
  });

  it('Then without parcels it says who can look for them', async () => {
    expect.assertions(1);
    const page = await openPage('/oggi/casa');

    await page.give(sampleAnswer());

    expect(textsOf(page, '[aria-labelledby=parcels] :is(p, li)')).toEqual([
      'Nessun pacco in arrivo. Claude può cercarli nelle tue mail.',
    ]);
  });

  it('Then when the report does not arrive it says why, and tries again when asked', async () => {
    expect.assertions(3);
    const page = await openPage('/oggi/casa');

    await page.lose();

    expect(textsOf(page, '.headline')).toEqual(['Qui è tutto vuoto, per ora.']);

    find(page.element(), '[data-automation=retry]').click();
    await page.settle();
    page.http.expectOne('/api/report').flush(sampleAnswer({ house: HOUSE }));
    await page.settle();

    expect(textsOf(page, '.headline')).toEqual(['Un guasto: Foto. Il resto funziona.']);
    expect(page.element().querySelector('report-load-problem')).toBeNull();
  });
});
