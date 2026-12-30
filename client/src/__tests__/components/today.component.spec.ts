import { ViewportScroller } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CONSTANTS, ICONS } from '@constants';
import { DENTIST } from '../mocks/appointment.mock';
import { HOUSE } from '../mocks/house.mock';
import { NEWS } from '../mocks/news.mock';
import { TOWN } from '../mocks/place.mock';
import { TODAY_ANSWER } from '../mocks/report.mock';
import { TRIP } from '../mocks/trip.mock';
import { type OpenPage, openPage } from '../support/open-page';
import { dragLineTo, point } from '../support/pointing';
import { find, textOf } from '../support/render';
import { sampleAnswer, sampleWeather, windyWeather } from '../support/sample-report';

/**
 * @param page - the page.
 * @param selector - some of its parts.
 * @returns the text of each.
 */
function textsOf({ element }: OpenPage, selector: string): string[] {
  return [...element().querySelectorAll(selector)].map(part => textOf(part).replaceAll('\u00a0', ' '));
}

describe('Given the page of the day', () => {
  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });

  it('Then until the report arrives it says so, with the sky of the day', async () => {
    expect.assertions(3);

    const page = await openPage('/oggi');

    expect(textsOf(page, 'p')).toEqual(['Un attimo…']);
    expect(find(page.element(), 'report-sky').dataset['condition']).toBe('clear');
    expect(document.body.style.getPropertyValue('--h')).toBe(String(CONSTANTS.FIRST_SKY.hue));
  });

  it('Then with the report it says the day, over its sky and in its colours', async () => {
    expect.assertions(4);
    const page = await openPage('/oggi');

    await page.give({ ...TODAY_ANSWER, weather: sampleWeather(['rain', 72]) });

    expect(textsOf(page, 'report-sky-card p').slice(0, 3)).toEqual([
      'Lunedì 28 dicembre, Borgo',
      'max massima 7° min minima −2°',
      'Grigio ma asciutto. Niente ombrello.',
    ]);
    expect(textsOf(page, 'report-day-line')).toEqual(['Alba 7:50 Adesso 6°, pioggia Tramonto 16:40']);
    expect(find(page.element(), 'report-sky').dataset['condition']).toBe('rain');
    expect(document.body.style.getPropertyValue('--c')).toBe(String(CONSTANTS.SKY.CHROMA.rain));
  });

  it('Then it lists what comes next, with the time and what it is, and each opens its page', async () => {
    expect.assertions(3);
    const page = await openPage('/oggi');

    await page.give(TODAY_ANSWER);
    const rows = [...page.element().querySelectorAll('report-sky-card li a')];

    expect(textsOf(page, 'report-sky-card li')).toEqual(['11:30 Videochiamata', '14:00 Pioggia fino alle 18']);
    // The appointment has a dot, the rain its drawing.
    expect(rows.map(row => !!row.querySelector('svg'))).toEqual([false, true]);
    expect(rows.map(row => row.getAttribute('href'))).toEqual(['/agenda', '/meteo']);
  });

  it('Then before an appointment with a way to go there is the hour to leave, with its drawing', async () => {
    expect.assertions(2);
    const page = await openPage('/oggi');

    await page.give({ ...TODAY_ANSWER, days: [{ day: '2026-12-28', appointments: [DENTIST] }] });

    expect(textsOf(page, 'report-sky-card li').slice(0, 2)).toEqual([
      '11:15 Si parte (25 minuti in auto)',
      '12:00 Dentista',
    ]);
    expect(page.element().querySelector('report-sky-card li path')?.getAttribute('d')).toBe(ICONS.car);
  });

  it('Then its tiles say the main thing of each page, and open it', async () => {
    expect.assertions(3);
    localStorage.setItem(CONSTANTS.READ_STORAGE_KEY, '["film"]');
    const page = await openPage('/oggi');
    await page.give({ ...TODAY_ANSWER, house: HOUSE, news: NEWS, trips: [TRIP] });

    expect(textsOf(page, 'report-tile a')).toEqual([
      'Agenda Un’ora e mezza libera, poi Videochiamata. Alle 11:30',
      'Scadenze Pagare il bollo, domani.',
      // The first story still to read.
      'Notizie Un inedito nel cassetto Libri, libri.example Ne restano due, un minuto',
      'Viaggi Giro dell’isola tra 40 giorni. Là sono le 8:00',
      'Casa Un guasto: Foto. Il resto funziona.',
    ]);
    expect([...page.element().querySelectorAll('report-tile a')].map(tile => tile.getAttribute('href'))).toEqual([
      '/agenda',
      '/agenda#scadenze',
      '/notizie#libro',
      '/oggi/viaggi',
      '/oggi/casa',
    ]);

    find(page.element(), '[data-automation=agenda-tile] a').click();
    const router = TestBed.inject(Router);
    // The other page is loaded now, the first time it opens.
    await vi.waitUntil(() => router.url !== '/oggi');

    expect(router.url).toBe('/agenda');
  });

  it('Then the pages that wait are listed after the rest, each with its colour', async () => {
    expect.assertions(3);
    const page = await openPage('/oggi');

    await page.give(TODAY_ANSWER);
    const links = [...page.element().querySelectorAll<HTMLElement>('[aria-labelledby=paused] a')];

    expect(textsOf(page, '#paused')).toEqual(['In pausa, aspettano un’AI in casa']);
    expect(links.map(link => [textOf(link), link.getAttribute('href')])).toEqual([
      ['Soldi', '/soldi'],
      ['Salute', '/oggi/salute'],
    ]);
    expect(links.map(({ style }) => style.getPropertyValue('--h'))).toEqual([
      String(CONSTANTS.PAGES.MONEY.hue),
      String(CONSTANTS.PAGES.HEALTH.hue),
    ]);
  });

  it('Then without an assistant what only one writes waits with them', async () => {
    expect.assertions(3);
    const page = await openPage('/oggi');

    await page.give(sampleAnswer({ assistant: false }));

    expect(textsOf(page, 'report-tile h2')).toEqual(['Agenda', 'Notizie']);
    expect(
      [...page.element().querySelectorAll('[aria-labelledby=paused] a')].map(link => link.getAttribute('href')),
    ).toEqual(['/agenda#scadenze', '/oggi/casa', '/oggi/viaggi', '/soldi', '/oggi/salute']);

    // What was written before is there in any case.
    await page.give({ ...TODAY_ANSWER, assistant: false });

    expect(textsOf(page, 'report-tile a')).toEqual([
      'Agenda Un’ora e mezza libera, poi Videochiamata. Alle 11:30',
      'Scadenze Pagare il bollo, domani.',
      'Notizie Nessun sito collegato. Dimmi quali leggi.',
      'Viaggi In pausa, in attesa di un’AI in casa.',
      'Casa In pausa, in attesa di un’AI in casa.',
    ]);
  });

  it('Then with the services at home they are beside the agenda', async () => {
    expect.assertions(2);
    const page = await openPage('/oggi');

    await page.give(sampleAnswer({ assistant: false, house: HOUSE }));

    expect(textsOf(page, 'report-tile h2')).toEqual(['Agenda', 'Casa', 'Notizie']);
    expect(textsOf(page, '[aria-labelledby=paused] a')).toEqual(['Scadenze', 'Viaggi', 'Soldi', 'Salute']);
  });

  it('Then a strong wind is in the list of what comes next, with its drawing', async () => {
    expect.assertions(2);
    const page = await openPage('/oggi');

    await page.give(sampleAnswer({ weather: windyWeather(12, 14) }));

    expect(textsOf(page, 'report-sky-card li')).toEqual(['12:00 Vento forte fino alle 14']);
    expect(page.element().querySelector('report-sky-card li path')?.getAttribute('d')).toBe(ICONS.wind);
  });

  it('Then its sky opens the page of the weather, which has the hours and the days', async () => {
    expect.assertions(4);
    const page = await openPage('/oggi');
    await page.give(TODAY_ANSWER);
    const sky = find(page.element(), 'report-sky-card > a');

    expect(page.element().querySelector('report-hour-list, report-day-list')).toBeNull();
    // The bar of the sections has the same link, with its name: this one is for a finger alone.
    expect([sky.tabIndex, sky.getAttribute('aria-hidden')]).toEqual([-1, 'true']);

    sky.click();
    const router = TestBed.inject(Router);
    await vi.waitUntil(() => router.url !== '/oggi');
    // The address changes a moment before the page is drawn.
    await page.settle();

    expect(router.url).toBe('/meteo');
    expect(page.element().querySelectorAll('report-hour-list, report-day-list')).toHaveLength(2);
  });

  it('Then dragging the line of the day changes the words, and they come back', async () => {
    expect.assertions(4);
    const page = await openPage('/oggi');
    await page.give(TODAY_ANSWER);
    const line = find(page.element(), '[data-automation=day-line]');
    vi.useFakeTimers();

    dragLineTo(line, 14.5);
    TestBed.tick();

    expect(textsOf(page, 'report-day-line b')).toEqual(['6°, pioggia alle 14:30']);
    expect(find(page.element(), 'report-sky').dataset).toMatchObject({ condition: 'rain', peeking: '' });

    point(line, 'pointercancel', 0);
    vi.advanceTimersByTime(CONSTANTS.PEEK_MS);
    TestBed.tick();

    expect(textsOf(page, 'report-day-line b')).toEqual(['Adesso 6°, nuvole']);
    expect(find(page.element(), 'report-sky').dataset['peeking']).toBeUndefined();
  });

  it('Then without a forecast there is the rest', async () => {
    expect.assertions(3);
    const page = await openPage('/oggi');

    await page.give(sampleAnswer({ weather: undefined, calendars: [] }));

    expect(textsOf(page, 'report-sky-card p')).toEqual([
      'Lunedì 28 dicembre, Borgo',
      `${CONSTANTS.NO_HEADLINE.lead} ${CONSTANTS.NO_HEADLINE.rest}`,
    ]);
    expect(textsOf(page, 'report-tile h2, [aria-labelledby=paused] a')).toEqual([
      'Agenda',
      'Scadenze',
      'Notizie',
      'Viaggi',
      'Casa',
      'Soldi',
      'Salute',
    ]);
    expect(page.element().querySelector('report-day-line, report-sky, report-sky-card ul')).toBeNull();
  });

  it('Then the first time it asks where the person is, and shows the day there from its top', async () => {
    expect.assertions(5);
    const page = await openPage('/oggi');
    const scrollToPosition = vi.spyOn(TestBed.inject(ViewportScroller), 'scrollToPosition').mockReturnValue();

    await page.give(sampleAnswer({ place: undefined, weather: undefined, recentPlaces: [TOWN] }));

    expect(textsOf(page, 'report-sky-card p')).toEqual(['Dove sei? Così so che cielo hai.']);
    expect(page.element().querySelector('a')).toBeNull();

    find(page.element(), '[data-automation=place]').click();
    await page.settle();
    page.http.expectOne({ method: 'PUT', url: '/api/places/current' }).flush(TODAY_ANSWER);
    await page.settle();

    expect(textsOf(page, 'report-sky-card p')[0]).toBe('Lunedì 28 dicembre, Borgo');
    expect(page.element().querySelector('report-place-picker')).toBeNull();
    expect(scrollToPosition).toHaveBeenCalledExactlyOnceWith([0, 0]);
  });

  describe('When the report does not arrive', () => {
    it('Then the page says why, and tries again when asked', async () => {
      expect.assertions(4);
      const page = await openPage('/oggi');

      await page.lose();

      expect(textsOf(page, '.headline')).toEqual(['Qui è tutto vuoto, per ora.']);
      expect(textOf(find(page.element().parentElement ?? page.element(), '[role=alert]'))).toContain(
        'Non arrivo al server.',
      );

      find(page.element(), '[data-automation=retry]').click();
      await page.settle();
      page.http.expectOne('/api/report').flush(TODAY_ANSWER);
      await page.settle();

      expect(textsOf(page, '[data-automation=headline]')).toEqual(['Grigio ma asciutto. Niente ombrello.']);
      expect(page.element().querySelector('report-load-problem')).toBeNull();
    });

    it('Then the one before stays, with a line that says so', async () => {
      expect.assertions(2);
      const page = await openPage('/oggi');
      await page.give(TODAY_ANSWER);

      await page.lose();

      expect(textsOf(page, '[role=status]')).toEqual([
        'Non arrivo al server. Vedi l’ultima versione arrivata. Riprova',
      ]);
      expect(textsOf(page, '[data-automation=headline]')).toEqual(['Grigio ma asciutto. Niente ombrello.']);
    });
  });
});
