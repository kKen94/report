import { afterEach, describe, expect, it } from 'vitest';
import { CONSTANTS } from '@constants';
import { KITCHEN } from '../mocks/kitchen.mock';
import { type OpenPage, openPage } from '../support/open-page';
import { find, textOf } from '../support/render';
import { dinnerOfDishes } from '../support/sample-kitchen';
import { sampleAnswer } from '../support/sample-report';

/**
 * @param page - the page.
 * @param selector - some of its parts.
 * @returns the text of each.
 */
function textsOf({ element }: OpenPage, selector: string): string[] {
  return [...element().querySelectorAll(selector)].map(part => textOf(part).replaceAll('\u00a0', ' '));
}

describe('Given the page of the kitchen', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('Then until the report arrives it says so, in its own colour', async () => {
    expect.assertions(3);

    const page = await openPage('/oggi/cena');

    expect(textsOf(page, 'p')).toEqual(['Un attimo…']);
    expect(document.body.style.getPropertyValue('--h')).toBe(String(CONSTANTS.PAGES.KITCHEN.hue));
    expect(document.body.dataset['night']).toBeUndefined();
  });

  it('Then it says what there is to eat and to buy, over a full plate', async () => {
    expect.assertions(4);
    const page = await openPage('/oggi/cena');

    await page.give(sampleAnswer({ kitchen: KITCHEN }));

    expect(textsOf(page, 'report-hero p')).toEqual([
      'Gnocchi al pesto. Mancano due cose.',
      '40 minuti per due, con Spinaci al limone',
    ]);
    expect(page.element().querySelectorAll('report-plate path')).toHaveLength(2);
    expect(textsOf(page, '[aria-labelledby=shopping] :is(h2, p, li)')).toEqual([
      'Da comprare',
      'Aggiornato alle 9:58',
      'Frutta e verdura Patate, Limone',
      'Scaffale Olio, Caffè',
      'Carne e pesce Orate',
      'Da controllare in casa Farina',
    ]);
    expect(textsOf(page, '[aria-labelledby=meals] :is(h2, p, li)').slice(0, 3)).toEqual([
      'In programma',
      'Dal menu della settimana',
      'Insalata di farro Oggi a pranzo',
    ]);
  });

  it('Then each part leads to the page of menu where it is changed', async () => {
    expect.assertions(1);
    const page = await openPage('/oggi/cena');
    await page.give(sampleAnswer({ kitchen: KITCHEN }));

    const links = ['shopping', 'recipe', 'week'].map(name => find(page.element(), `a[data-automation=${name}]`));

    // The page of another app does not learn from where it was opened.
    expect(links.map(link => ['href', 'target', 'rel'].map(name => link.getAttribute(name)))).toEqual([
      ['https://menu.test/spesa', '_blank', 'noreferrer'],
      ['https://menu.test/ricette/gnocchi-al-pesto', '_blank', 'noreferrer'],
      ['https://menu.test/settimana', '_blank', 'noreferrer'],
    ]);
  });

  it('Then with nothing planned and nothing to buy the plate is empty, and no list is', async () => {
    expect.assertions(4);
    const page = await openPage('/oggi/cena');

    await page.give(sampleAnswer({ kitchen: dinnerOfDishes() }));

    expect(page.element().querySelectorAll('report-plate path')).toHaveLength(0);
    expect(page.element().querySelectorAll('ul')).toHaveLength(0);
    expect(textsOf(page, 'report-row-list p')).toEqual([
      'Aggiornato alle 9:58',
      'Non c’è niente in lista.',
      'Dal menu della settimana',
      'Per i prossimi giorni non c’è ancora niente.',
    ]);
    expect(textsOf(page, 'a.chip')).toEqual(['Apri la spesa', 'Apri la settimana']);
  });

  it('Then when menu does not answer there is only the way to open it', async () => {
    expect.assertions(3);
    const page = await openPage('/oggi/cena');

    await page.give(sampleAnswer({ kitchen: { address: KITCHEN.address, days: [], shopping: [] } }));

    expect(textsOf(page, 'report-hero p')).toEqual(['Non so cosa si mangia. L’app menu non risponde.']);
    expect(textsOf(page, 'a.chip')).toEqual(['Apri menu']);
    expect(find(page.element(), '[data-automation=menu]').getAttribute('href')).toBe('https://menu.test');
  });

  it('Then without menu it says how to connect it', async () => {
    expect.assertions(3);
    const page = await openPage('/oggi/cena');

    await page.give(sampleAnswer());

    expect(textsOf(page, 'h2')).toEqual(['Collega menu']);
    expect(textsOf(page, 'code')).toEqual(['REPORT_MENU_URL']);
    expect(page.element().querySelector('a.chip')).toBeNull();
  });

  it('Then when the report does not arrive it says why, and tries again when asked', async () => {
    expect.assertions(3);
    const page = await openPage('/oggi/cena');

    await page.lose();

    expect(textsOf(page, '.headline')).toEqual(['Qui è tutto vuoto, per ora.']);

    find(page.element(), '[data-automation=retry]').click();
    await page.settle();
    page.http.expectOne('/api/report').flush(sampleAnswer({ kitchen: KITCHEN }));
    await page.settle();

    expect(textsOf(page, '.headline')).toEqual(['Gnocchi al pesto. Mancano due cose.']);
    expect(page.element().querySelector('report-load-problem')).toBeNull();
  });
});
