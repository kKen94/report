import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CONSTANTS } from '@constants';
import { TRIP, TRIP_GOING_ON } from '../mocks/trip.mock';
import { type OpenPage, openPage } from '../support/open-page';
import { find, textOf } from '../support/render';
import { sampleAnswer, sampleWeather } from '../support/sample-report';

/**
 * @param page - the page.
 * @param selector - some of its parts.
 * @returns the text of each.
 */
function textsOf({ element }: OpenPage, selector: string): string[] {
  return [...element().querySelectorAll(selector)].map(part => textOf(part).replaceAll('\u00a0', ' '));
}

describe('Given the page of the trips', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('Then until the report arrives it says so, in its own colour', async () => {
    expect.assertions(4);

    const page = await openPage('/oggi/viaggi');

    expect(textsOf(page, 'p')).toEqual(['Un attimo…']);
    expect(document.body.style.getPropertyValue('--h')).toBe(String(CONSTANTS.PAGES.TRIPS.hue));
    expect(document.body.style.getPropertyValue('--c')).toBe('1');
    expect(document.body.dataset['night']).toBeUndefined();
  });

  it('Then it says how far the trip is, with the light here and there', async () => {
    expect.assertions(4);
    const page = await openPage('/oggi/viaggi');

    await page.give(sampleAnswer({ trips: [TRIP] }));

    expect(textsOf(page, '[data-automation=headline]')).toEqual([
      'Giro dell’isola tra 40 giorni. Quando arrivi il sole sta su dieci ore e mezza.',
    ]);
    expect(textsOf(page, '#light')).toEqual(['Luce, qui e là']);
    expect(textsOf(page, '[data-automation=lights] li')).toEqual([
      'Borgo , 10:00 8 ore e 50 di luce 6°, nuvole',
      expect.stringMatching(/^Isola , 8:00 9 ore e \d+ di luce 2 ore indietro$/),
    ]);
    expect(
      [...page.element().querySelectorAll('[role=img]')].map(bar =>
        bar.getAttribute('aria-label')?.replaceAll('\u00a0', ' '),
      )[0],
    ).toBe('Il sole sorge alle 7:50 e cala alle 16:40');
  });

  it('Then it lists where to sleep, what to keep at hand and what comes after', async () => {
    expect.assertions(4);
    const page = await openPage('/oggi/viaggi');

    const later = { ...TRIP, id: 2, name: 'Mare', firstDay: '2027-05-01', lastDay: '2027-05-08' };
    await page.give(sampleAnswer({ trips: [TRIP, later] }));

    expect(textsOf(page, 'report-row-list h2')).toEqual(['Dove dormi', 'Mare', 'Senza rete']);
    expect(textsOf(page, '[aria-labelledby=stays] li b')).toEqual([
      'Locanda del Porto',
      'Puoi disdire gratis fino al 1° febbraio',
      'Rifugio',
    ]);
    expect(textsOf(page, '[aria-labelledby=note] p')).toEqual(['Prenotazione ABC123']);
    // Without its weather there is none to say where it comes from.
    expect(page.element().querySelector('a[href="https://open-meteo.com/"]')).toBeNull();
  });

  it('Then during the trip it has the weather there, with who made it, and how to have the hours of there', async () => {
    expect.assertions(3);
    const page = await openPage('/oggi/viaggi');

    await page.give(sampleAnswer({ trips: [{ ...TRIP_GOING_ON, weather: sampleWeather() }] }));

    expect(textsOf(page, '[aria-labelledby=days] li')).toEqual([
      'Domani nuvole, minima −1° massima 8°',
      'Mercoledì nuvole, minima 0° massima 9°',
    ]);
    expect(textsOf(page, 'report-weather-source')).toEqual(['Aggiornato alle 9:45 da Open-Meteo.com']);
    expect(textsOf(page, '[data-automation=hint]')).toEqual([
      'Quando arrivi dimmi dove sei, nelle impostazioni: le ore diventano quelle di là.',
    ]);
  });

  it('Then when it is night there the page is dark', async () => {
    expect.assertions(2);
    const page = await openPage('/oggi/viaggi', 22);

    await page.give(sampleAnswer({ trips: [TRIP] }));

    expect(document.body.dataset['night']).toBe('');
    expect(page.element().querySelector('.fill-sun')).toBeNull();
  });

  it('Then without a trip it says how to have one, and nothing else', async () => {
    expect.assertions(3);
    const page = await openPage('/oggi/viaggi');

    await page.give(sampleAnswer());

    expect(textsOf(page, '[data-automation=headline]')).toEqual([
      'Nessun viaggio in vista. Raccontane uno all’assistente.',
    ]);
    expect(textsOf(page, 'h2')).toEqual([]);
    expect(page.element().querySelector('report-horizon')).not.toBeNull();
  });

  it('Then once the report is for the place of the trip there is its light alone', async () => {
    expect.assertions(2);
    const page = await openPage('/oggi/viaggi');

    await page.give(sampleAnswer({ trips: [TRIP], place: TRIP.place }));

    expect(textsOf(page, '#light')).toEqual(['La luce di oggi']);
    expect(page.element().querySelectorAll('[data-automation=lights] li')).toHaveLength(1);
  });

  it('Then its arrow leads back to the day', async () => {
    expect.assertions(2);
    const page = await openPage('/oggi/viaggi');
    const arrow = find(page.element(), '[data-automation=back]');

    expect(arrow.getAttribute('aria-label')).toBe('Torna a Oggi');

    arrow.click();
    const router = TestBed.inject(Router);
    await vi.waitUntil(() => router.url !== '/oggi/viaggi');

    expect(router.url).toBe('/oggi');
  });

  it('Then when the report does not arrive it says why, and tries again when asked', async () => {
    expect.assertions(3);
    const page = await openPage('/oggi/viaggi');

    await page.lose();

    expect(textsOf(page, '.headline')).toEqual(['Qui è tutto vuoto, per ora.']);

    find(page.element(), '[data-automation=retry]').click();
    await page.settle();
    page.http.expectOne('/api/report').flush(sampleAnswer({ trips: [TRIP] }));
    await page.settle();

    expect(textsOf(page, '#stays')).toEqual(['Dove dormi']);
    expect(page.element().querySelector('report-load-problem')).toBeNull();
  });
});
