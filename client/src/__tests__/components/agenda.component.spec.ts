import { afterEach, describe, expect, it } from 'vitest';
import { CONSTANTS } from '@constants';
import { type OpenPage, openPage } from '../support/open-page';
import { find, textOf } from '../support/render';
import { appointment, isoAt, sampleAnswer } from '../support/sample-report';

const ANSWER = sampleAnswer({
  days: [
    {
      day: '2026-12-28',
      appointments: [
        appointment('Festa'),
        appointment('Corsa', [7, 8]),
        appointment('Cena', [20, 22], 'Trattoria da Anna'),
      ],
    },
    { day: '2026-12-31', appointments: [appointment('Veglione', [24 * 3 + 21, 24 * 3 + 23])] },
  ],
  deadlines: [
    { id: 1, title: 'Pagare il bollo', day: '2026-12-29', done: false },
    { id: 2, title: 'Libri', day: '2026-12-30', note: 'Sono tre', done: true },
  ],
});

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
 * @returns the boxes of the deadlines.
 */
function boxesOf({ element }: OpenPage): HTMLInputElement[] {
  return [...element().querySelectorAll<HTMLInputElement>('[data-automation=deadline]')];
}

describe('Given the page of the agenda', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('Then until the report arrives it says so, in its own colour', async () => {
    expect.assertions(2);

    const page = await openPage('/agenda');

    expect(textsOf(page, 'p')).toEqual(['Un attimo…']);
    expect(document.body.style.getPropertyValue('--h')).toBe(String(CONSTANTS.AGENDA_TINT.hue));
  });

  it('Then it says how the day goes on, and where the next appointment is', async () => {
    expect.assertions(2);
    const page = await openPage('/agenda');

    await page.give(ANSWER);

    expect(textsOf(page, '[data-automation=headline]')).toEqual(['Niente fino alle 20, poi Cena.']);
    expect(textsOf(page, 'section:first-child p')[1]).toBe('Alle 20 Trattoria da Anna');
  });

  it('Then it opens on the appointments of today, and goes to the ones of the day chosen', async () => {
    expect.assertions(5);
    const page = await openPage('/agenda');
    await page.give(ANSWER);

    expect(textsOf(page, '#day')).toEqual(['Oggi']);
    expect(textsOf(page, '[data-automation=events] li')).toEqual([
      'Festa Tutto il giorno',
      '7:00 Corsa Finito',
      '20:00 Cena Fino alle 22, Trattoria da Anna',
    ]);

    find(page.element(), '[data-automation="2026-12-31"]').click();
    await page.settle();

    expect(textsOf(page, '#day')).toEqual(['Giovedì 31 dicembre']);
    expect(textsOf(page, '[data-automation=events] li')).toEqual(['21:00 Veglione Fino alle 23']);
    expect(
      [...page.element().querySelectorAll('[aria-pressed=true]')].map(day => day.getAttribute('aria-label')),
    ).toEqual(['giovedì 31 dicembre, un impegno']);
  });

  it('Then a day without appointments says so, and a calendar that has stopped too', async () => {
    expect.assertions(2);
    const page = await openPage('/agenda');
    await page.give({ ...ANSWER, calendars: [{ name: 'Lavoro', readAt: isoAt(2) }] });

    find(page.element(), '[data-automation="2026-12-30"]').click();
    await page.settle();

    expect(textsOf(page, '[data-automation=events] li')).toEqual(['Nessun impegno in calendario.']);
    expect(textsOf(page, '[aria-labelledby=day] > p')).toEqual([
      'Il calendario «Lavoro» non risponde: ultima lettura alle 2.',
    ]);
  });

  it('Then a deadline is ticked with a tap, and the tick is taken back with another', async () => {
    expect.assertions(4);
    const page = await openPage('/agenda');
    await page.give(ANSWER);

    expect(textsOf(page, '#scadenze li')).toEqual(['Pagare il bollo Domani', 'Libri Fatta. Sono tre']);
    expect(boxesOf(page).map(({ checked }) => checked)).toEqual([false, true]);

    boxesOf(page)[0]?.click();
    await page.settle();
    const { request } = page.http.expectOne('/api/deadlines/1');

    expect([request.method, request.body]).toEqual(['PATCH', { done: true }]);

    boxesOf(page)[1]?.click();
    await page.settle();

    expect(boxesOf(page).map(({ checked }) => checked)).toEqual([true, false]);
  });

  it('Then without deadlines it says how to have one', async () => {
    expect.assertions(1);
    const page = await openPage('/agenda');

    await page.give(sampleAnswer());

    expect(textsOf(page, '#scadenze li')).toEqual(['Nessuna scadenza. Dettane una a Claude.']);
  });

  describe('When the report does not arrive', () => {
    it('Then the page says why, and tries again when asked', async () => {
      expect.assertions(3);
      const page = await openPage('/agenda');

      await page.lose();

      expect(textsOf(page, '.headline')).toEqual(['Qui è tutto vuoto, per ora.']);

      find(page.element(), '[data-automation=retry]').click();
      await page.settle();
      page.http.expectOne('/api/report').flush(ANSWER);
      await page.settle();

      expect(textsOf(page, '#day')).toEqual(['Oggi']);
      expect(page.element().querySelector('report-load-problem')).toBeNull();
    });

    it('Then the one before stays, and a line says what becomes of the ticks', async () => {
      expect.assertions(2);
      const page = await openPage('/agenda');
      await page.give(ANSWER);

      await page.lose();

      expect(textsOf(page, '[role=status]')).toEqual(['Non arrivo al server. Le spunte partono appena torna. Riprova']);
      expect(boxesOf(page)).toHaveLength(2);
    });
  });
});
