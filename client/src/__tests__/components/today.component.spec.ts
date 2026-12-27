import { ViewportScroller } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CONSTANTS } from '@constants';
import { type OpenPage, openPage } from '../support/open-page';
import { find, textOf } from '../support/render';
import { appointment, atHourOf, sampleAnswer, sampleWeather } from '../support/sample-report';

const ANSWER = sampleAnswer({
  weather: sampleWeather(['cloud', 14], ['rain', 4], ['cloud', 1]),
  days: [{ day: '2026-12-28', appointments: [appointment('Videochiamata', [11.5, 12.25])] }],
  deadlines: [{ id: 1, title: 'Pagare il bollo', day: '2026-12-29', done: false }],
});

const PLACE = { id: 1, name: 'Borgo', latitude: 43.8, longitude: 11.25, timeZone: 'Europe/Rome' };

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

    await page.give({ ...ANSWER, weather: sampleWeather(['rain', 72]) });

    expect(textsOf(page, 'section:first-child p').slice(0, 2)).toEqual([
      'Lunedì 28 dicembre, Borgo',
      'Grigio ma asciutto. Niente ombrello.',
    ]);
    expect(textsOf(page, 'report-day-line')).toEqual(['Alba 7:50 Adesso 6°, pioggia Tramonto 16:40']);
    expect(find(page.element(), 'report-sky').dataset['condition']).toBe('rain');
    expect(document.body.style.getPropertyValue('--c')).toBe(String(CONSTANTS.SKY.CHROMA.rain));
  });

  it('Then it lists what comes next, with the time and what it is', async () => {
    expect.assertions(2);
    const page = await openPage('/oggi');

    await page.give(ANSWER);

    expect(textsOf(page, 'ul li')).toEqual(['11:30 Videochiamata', '14:00 Pioggia fino alle 18']);
    // The appointment has a dot, the rain its drawing.
    expect([...page.element().querySelectorAll('ul li')].map(row => !!row.querySelector('svg'))).toEqual([false, true]);
  });

  it('Then its tiles say how the day goes and what is left to do, and open the agenda there', async () => {
    expect.assertions(4);
    const page = await openPage('/oggi');
    await page.give(ANSWER);

    expect(textsOf(page, 'a.tile')).toEqual(['Agenda Videochiamata alle 11:30', 'Scadenze Pagare il bollo domani']);
    expect(find(page.element(), '[data-automation=agenda-tile]').getAttribute('href')).toBe('/agenda');
    expect(find(page.element(), '[data-automation=deadlines-tile]').getAttribute('href')).toBe('/agenda#scadenze');

    find(page.element(), '[data-automation=agenda-tile]').click();
    const router = TestBed.inject(Router);
    // The other page is loaded now, the first time it opens.
    await vi.waitUntil(() => router.url !== '/oggi');

    expect(router.url).toBe('/agenda');
  });

  it('Then it has the weather of the hours and of the days', async () => {
    expect.assertions(4);
    const page = await openPage('/oggi');

    await page.give(ANSWER);

    expect(textsOf(page, '[aria-labelledby=hours] li').slice(0, 5)).toEqual([
      'Ora nuvole 6°',
      '11 nuvole 6°',
      '12 nuvole 6°',
      '13 nuvole 6°',
      '14 pioggia 6°',
    ]);
    expect(textsOf(page, '[aria-labelledby=hours] p')).toEqual(['Aggiornato alle 9:45 da Open-Meteo.com']);
    expect(textsOf(page, '[aria-labelledby=days] li').slice(0, 2)).toEqual([
      'Domani nuvole, minima −1° massima 8°',
      'Mercoledì nuvole, minima 0° massima 9°',
    ]);
    expect(find(page.element(), '[aria-labelledby=days] .bg-strong').style.left).toBe('0%');
  });

  it('Then it says once how old the forecast is and who made it, also when only the days are left', async () => {
    expect.assertions(3);
    const page = await openPage('/oggi');
    const sources = (): string[] => textsOf(page, 'section:has(a[href="https://open-meteo.com/"]) h2');

    await page.give(ANSWER);

    expect(sources()).toEqual(['Ora per ora']);

    await page.give({ ...ANSWER, weather: { ...sampleWeather(['cloud', 1]), hours: [] } });

    expect(sources()).toEqual(['Prossimi giorni']);
    expect(textsOf(page, '[aria-labelledby=days] p')).toEqual(['Aggiornato alle 9:45 da Open-Meteo.com']);
  });

  it('Then dragging the line of the day changes the words, and they come back', async () => {
    expect.assertions(4);
    const page = await openPage('/oggi');
    await page.give(ANSWER);
    const bar = find(page.element(), '[data-automation=day-line]') as HTMLInputElement;
    vi.useFakeTimers();

    bar.valueAsNumber = atHourOf(14.5);
    bar.dispatchEvent(new Event('input'));
    TestBed.tick();

    expect(textsOf(page, 'report-day-line b')).toEqual(['6°, pioggia alle 14:30']);
    expect(find(page.element(), 'report-sky').dataset).toMatchObject({ condition: 'rain', peeking: '' });

    bar.dispatchEvent(new Event('change'));
    vi.advanceTimersByTime(CONSTANTS.PEEK_MS);
    TestBed.tick();

    expect(textsOf(page, 'report-day-line b')).toEqual(['Adesso 6°, nuvole']);
    expect(find(page.element(), 'report-sky').dataset['peeking']).toBeUndefined();
  });

  it('Then without a forecast there is the rest', async () => {
    expect.assertions(3);
    const page = await openPage('/oggi');

    await page.give(sampleAnswer({ weather: undefined, calendars: [] }));

    expect(textsOf(page, 'section p').slice(0, 2)).toEqual([
      'Lunedì 28 dicembre, Borgo',
      `${CONSTANTS.NO_HEADLINE.lead} ${CONSTANTS.NO_HEADLINE.rest}`,
    ]);
    expect(textsOf(page, 'a')).toEqual(['Agenda Nessun calendario collegato', 'Scadenze Nessuna scadenza']);
    expect(page.element().querySelector('report-day-line, report-sky, [aria-labelledby=hours], ol')).toBeNull();
  });

  it('Then the first time it asks where the person is, and shows the day there from its top', async () => {
    expect.assertions(5);
    const page = await openPage('/oggi');
    const scrollToPosition = vi.spyOn(TestBed.inject(ViewportScroller), 'scrollToPosition').mockReturnValue();

    await page.give(sampleAnswer({ place: undefined, weather: undefined, recentPlaces: [PLACE] }));

    expect(textsOf(page, 'section:first-child p')).toEqual(['Dove sei? Così so che cielo hai.']);
    expect(page.element().querySelector('a')).toBeNull();

    find(page.element(), '[data-automation=place]').click();
    await page.settle();
    page.http.expectOne({ method: 'PUT', url: '/api/places/current' }).flush(ANSWER);
    await page.settle();

    expect(textsOf(page, 'section:first-child p')[0]).toBe('Lunedì 28 dicembre, Borgo');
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
      page.http.expectOne('/api/report').flush(ANSWER);
      await page.settle();

      expect(textsOf(page, '[data-automation=headline]')).toEqual(['Grigio ma asciutto. Niente ombrello.']);
      expect(page.element().querySelector('report-load-problem')).toBeNull();
    });

    it('Then the one before stays, with a line that says so', async () => {
      expect.assertions(2);
      const page = await openPage('/oggi');
      await page.give(ANSWER);

      await page.lose();

      expect(textsOf(page, '[role=status]')).toEqual([
        'Non arrivo al server. Vedi l’ultima versione arrivata. Riprova',
      ]);
      expect(textsOf(page, '[data-automation=headline]')).toEqual(['Grigio ma asciutto. Niente ombrello.']);
    });
  });
});
