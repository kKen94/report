import { afterEach, describe, expect, it } from 'vitest';
import { CONSTANTS, PAUSES } from '@constants';
import { DENTIST } from '../mocks/appointment.mock';
import { AGENDA_ANSWER } from '../mocks/report.mock';
import { type OpenPage, openPage } from '../support/open-page';
import { find, textOf } from '../support/render';
import { isoAt, sampleAnswer } from '../support/sample-report';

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
  return [...element().querySelectorAll<HTMLInputElement>('#scadenze [data-automation=tick]')];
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

    await page.give(AGENDA_ANSWER);

    expect(textsOf(page, '[data-automation=headline]')).toEqual(['Niente fino alle 20, poi Cena.']);
    expect(textsOf(page, 'section:first-child p')[1]).toBe('Alle 20 Trattoria da Anna');
  });

  it('Then it opens on the appointments of today, and goes to the ones of the day chosen', async () => {
    expect.assertions(6);
    const page = await openPage('/agenda');
    await page.give(AGENDA_ANSWER);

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
    // What is drawn is an abbreviation: who hears the page gets the whole day, as the name of the button.
    expect(textsOf(page, '[aria-pressed=true] > .sr-only')).toEqual(['giovedì 31 dicembre, un impegno']);
    expect(textsOf(page, '[aria-pressed=true] > [aria-hidden=true]')).toEqual(['gio 31']);
  });

  it('Then an appointment with a way to go says when to leave, and what the hour is made of', async () => {
    expect.assertions(3);
    const page = await openPage('/agenda');

    await page.give(sampleAnswer({ days: [{ day: '2026-12-28', appointments: [DENTIST] }] }));

    expect(textsOf(page, '[data-automation=departure]')).toEqual(['Parti alle 11:15 (25 minuti in auto)']);
    expect(textsOf(page, '[data-automation=departure] path')).toHaveLength(1);
    expect(textsOf(page, '#day ~ p')).toEqual([CONSTANTS.AGENDA.DEPARTURES_NOTE]);
  });

  it('Then a day without appointments says so, and a calendar that has stopped too', async () => {
    expect.assertions(2);
    const page = await openPage('/agenda');
    await page.give({ ...AGENDA_ANSWER, calendars: [{ name: 'Lavoro', readAt: isoAt(2) }] });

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
    await page.give(AGENDA_ANSWER);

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

  it.each([
    ['without a calendar it says how to connect one', [], ['Come si collega un calendario']],
    ['with one it does not', AGENDA_ANSWER.calendars, []],
  ])('Then %s', async (_case, calendars, expected) => {
    expect.assertions(1);
    const page = await openPage('/agenda');

    await page.give({ ...AGENDA_ANSWER, calendars });

    expect(textsOf(page, '#calendars')).toEqual(expected);
  });

  it.each([
    ['how to have one', true, [], 'Nessuna scadenza. Dettane una all’assistente.'],
    [
      'that they wait for an assistant, and that until then they can go in the calendar',
      false,
      AGENDA_ANSWER.calendars,
      `${PAUSES.DEADLINES} Intanto segnale in calendario: le trovi tra gli impegni.`,
    ],
    [
      'to connect a calendar first, when there is none for them to go in',
      false,
      [],
      `${PAUSES.DEADLINES} Intanto collega un calendario, e segnale lì.`,
    ],
  ])('Then without deadlines it says %s', async (_case, assistant, calendars, line) => {
    expect.assertions(1);
    const page = await openPage('/agenda');

    await page.give(sampleAnswer({ assistant, calendars }));

    expect(textsOf(page, '#scadenze li')).toEqual([line]);
  });

  it('Then the ones written before are there without an assistant too', async () => {
    expect.assertions(1);
    const page = await openPage('/agenda');

    await page.give({ ...AGENDA_ANSWER, assistant: false });

    expect(textsOf(page, '#scadenze li')).toEqual(['Pagare il bollo Domani', 'Libri Fatta. Sono tre']);
  });

  describe('When the report does not arrive', () => {
    it('Then the page says why, and tries again when asked', async () => {
      expect.assertions(3);
      const page = await openPage('/agenda');

      await page.lose();

      expect(textsOf(page, '.headline')).toEqual(['Qui è tutto vuoto, per ora.']);

      find(page.element(), '[data-automation=retry]').click();
      await page.settle();
      page.http.expectOne('/api/report').flush(AGENDA_ANSWER);
      await page.settle();

      expect(textsOf(page, '#day')).toEqual(['Oggi']);
      expect(page.element().querySelector('report-load-problem')).toBeNull();
    });

    it('Then the one before stays, and a line says what becomes of the ticks', async () => {
      expect.assertions(2);
      const page = await openPage('/agenda');
      await page.give(AGENDA_ANSWER);

      await page.lose();

      expect(textsOf(page, '[role=status]')).toEqual([
        'Non arrivo al server. Vedi l’ultima versione arrivata, e le spunte partono appena torna. Riprova',
      ]);
      expect(boxesOf(page)).toHaveLength(2);
    });
  });
});
