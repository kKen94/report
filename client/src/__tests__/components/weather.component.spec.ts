import { ViewportScroller } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { CONSTANTS } from '@constants';
import type { ReportAnswer } from '@models';
import { MEASURES } from '../mocks/measures.mock';
import { TOWN } from '../mocks/place.mock';
import { type OpenPage, openPage } from '../support/open-page';
import { dragLineTo, point } from '../support/pointing';
import { find, textOf } from '../support/render';
import { sampleAnswer, sampleWeather, windyWeather } from '../support/sample-report';
import { withHours } from '../support/sample-weather';

/**
 * @param page - the page.
 * @param selector - some of its parts.
 * @returns the text of each.
 */
function textsOf({ element }: OpenPage, selector: string): string[] {
  return [...element().querySelectorAll(selector)].map(part => textOf(part).replaceAll('\u00a0', ' '));
}

/**
 * Makes the report of a Monday with rain in the afternoon, and all that the weather measures.
 *
 * @returns the report, as the api writes it.
 */
function rainyAnswer(): ReportAnswer {
  const weather = sampleWeather(['cloud', 14], ['rain', 4], ['cloud', 1]);
  return sampleAnswer({
    weather: withHours(weather, hour => ({
      ...MEASURES,
      ...(hour >= 14 && hour < 18 && { chance: 85, rain: 1.2, wind: 20, windFrom: 0, humidity: 90 }),
    })),
  });
}

describe('Given the page of the weather', () => {
  afterEach(() => {
    vi.useRealTimers();
    localStorage.clear();
  });

  it('Then until the report arrives it says so, with the sky of the day', async () => {
    expect.assertions(3);

    const page = await openPage('/meteo');

    expect(textsOf(page, 'p')).toEqual(['Un attimo…']);
    expect(find(page.element(), 'report-sky').dataset['condition']).toBe('clear');
    expect(document.body.style.getPropertyValue('--h')).toBe(String(CONSTANTS.FIRST_SKY.hue));
  });

  it('Then with the report it says how it is now, over its sky and in its colours', async () => {
    expect.assertions(4);
    const page = await openPage('/meteo', 15);

    await page.give(rainyAnswer());

    expect(textsOf(page, 'report-sky-card p').slice(0, 3)).toEqual([
      'Borgo',
      'max massima 7° min minima −2°',
      'Pioggia, percepiti 3°.',
    ]);
    expect(textsOf(page, '[data-automation=weather-now] > b')).toEqual(['6°']);
    expect(textsOf(page, 'report-day-line')).toEqual(['Alba 7:50 Adesso Tramonto 16:40']);
    expect(document.body.style.getPropertyValue('--c')).toBe(String(CONSTANTS.SKY.CHROMA.rain));
  });

  it('Then it has what the weather measures, each with its drawing', async () => {
    expect.assertions(2);
    const page = await openPage('/meteo');

    await page.give(rainyAnswer());

    expect(textsOf(page, '[aria-label="Le misure"] li')).toEqual([
      'Vento: 12 km/h vento da nord-ovest',
      'Pioggia: 10% resta asciutto',
      'Umidità: 70% aria umida',
      'Raggi del sole: UV 1 raggi bassi',
      'Sole: 8 ore e 50 di luce',
      'Luna: Calante piena tra 25 giorni',
    ]);
    expect(
      [...page.element().querySelectorAll('[aria-label="Le misure"] li > div')].map(({ children }) =>
        children[0]?.localName.replace('report-', ''),
      ),
    ).toEqual(['compass', 'umbrella', 'drop', 'rays', 'sun-path', 'moon']);
  });

  it('Then it has the hours of a day and the days after, with where all of it comes from', async () => {
    expect.assertions(5);
    const page = await openPage('/meteo');

    await page.give(rainyAnswer());

    expect(textsOf(page, '[aria-labelledby=hours] li')).toHaveLength(24);
    expect(textsOf(page, '[aria-labelledby=hours] li')[4]).toBe('14 pioggia 6° probabilità 85% vento da nord a 20');
    expect(textsOf(page, '[aria-labelledby=hours] p')).toEqual([
      'Aggiornato alle 9:45 da Open-Meteo.com',
      'Vento in km/h',
    ]);
    expect(textsOf(page, '[aria-labelledby=days] button b')).toEqual([
      'Domani',
      'Mercoledì',
      'Giovedì',
      'Venerdì',
      'Sabato',
      'Domenica',
    ]);
    // Said once, over the first of the two.
    expect(page.element().querySelectorAll('report-weather-source')).toHaveLength(1);
  });

  it('Then with a strong wind the legend says what the numbers in bold are', async () => {
    expect.assertions(1);
    const page = await openPage('/meteo');

    await page.give(sampleAnswer({ weather: withHours(windyWeather(12, 14), hour => ({ ...MEASURES, gusts: hour })) }));

    expect(textsOf(page, '[aria-labelledby=hours] > p')).toEqual(['Vento in km/h, in grassetto le raffiche più forti']);
  });

  it('Then of a report kept by an older release it has what there is, without a legend for what there is not', async () => {
    expect.assertions(3);
    const page = await openPage('/meteo');

    await page.give(sampleAnswer());

    expect(textsOf(page, '[data-automation=headline]')).toEqual(['Nuvole.']);
    expect(textsOf(page, '[aria-label="Le misure"] li')).toHaveLength(3);
    expect(textsOf(page, '[aria-labelledby=hours] > p')).toEqual([]);
  });

  it('Then when only the days are left the source is over them', async () => {
    expect.assertions(2);
    const page = await openPage('/meteo');

    await page.give(sampleAnswer({ weather: { ...sampleWeather(), hours: [] } }));

    expect(textsOf(page, 'section h2')).toEqual(['Prossimi giorni']);
    expect(textsOf(page, '[aria-labelledby=days] report-weather-source')).toEqual([
      'Aggiornato alle 9:45 da Open-Meteo.com',
    ]);
  });

  it('Then a day opens on its hours and on what there is to know', async () => {
    expect.assertions(2);
    const page = await openPage('/meteo');
    await page.give(rainyAnswer());

    find(page.element(), '[data-automation="2026-12-29"]').click();
    await page.settle();

    expect(textsOf(page, '[data-automation=day] ol li')).toHaveLength(24);
    // Another release waits until it is closed: starting again would close it under the eyes of who reads.
    expect(page.element().querySelector(CONSTANTS.BUSY_WITH)).not.toBeNull();
  });

  it('Then dragging the line of the day measures another hour, which stays long enough to be read', async () => {
    expect.assertions(5);
    const page = await openPage('/meteo');
    await page.give(rainyAnswer());
    const line = find(page.element(), '[data-automation=day-line]');
    const bar = find(page.element(), 'report-day-line input');
    const falls = (): string | undefined => textsOf(page, '[aria-label="Le misure"] li')[1];
    vi.useFakeTimers();

    dragLineTo(line, 14.5);
    TestBed.tick();

    expect([textsOf(page, 'report-day-line b'), falls()]).toEqual([['Alle 14:30'], 'Pioggia: 85% 1,2 mm di pioggia']);
    // Who does not see the page hears the weather with the hour.
    expect(bar.getAttribute('aria-valuetext')?.replaceAll('\u00a0', ' ')).toBe('6°, pioggia alle 14:30');
    expect(find(page.element(), 'report-sky').dataset).toMatchObject({ condition: 'rain', peeking: '' });

    point(line, 'pointercancel', 0);
    vi.advanceTimersByTime(CONSTANTS.WEATHER.PEEK_MS - 1);
    TestBed.tick();

    expect(falls()).toBe('Pioggia: 85% 1,2 mm di pioggia');

    vi.advanceTimersByTime(1);
    TestBed.tick();

    expect([textsOf(page, 'report-day-line b'), falls()]).toEqual([['Adesso'], 'Pioggia: 10% resta asciutto']);
  });

  it('Then without a forecast it says that it does not know', async () => {
    expect.assertions(2);
    const page = await openPage('/meteo');

    await page.give(sampleAnswer({ weather: undefined }));

    expect(textsOf(page, 'report-sky-card p')).toEqual([
      'Borgo',
      `${CONSTANTS.NO_HEADLINE.lead} ${CONSTANTS.NO_HEADLINE.rest}`,
    ]);
    expect(page.element().querySelector('report-day-line, report-sky, section, li')).toBeNull();
  });

  it('Then the first time it asks where the person is, and shows the weather there from its top', async () => {
    expect.assertions(4);
    const page = await openPage('/meteo');
    const scrollToPosition = vi.spyOn(TestBed.inject(ViewportScroller), 'scrollToPosition').mockReturnValue();

    await page.give(sampleAnswer({ place: undefined, weather: undefined, recentPlaces: [TOWN] }));

    expect(textsOf(page, 'report-sky-card p')).toEqual(['Dove sei? Così so che cielo hai.']);

    find(page.element(), '[data-automation=place]').click();
    await page.settle();
    page.http.expectOne({ method: 'PUT', url: '/api/places/current' }).flush(rainyAnswer());
    await page.settle();

    expect(textsOf(page, 'report-sky-card p')[0]).toBe('Borgo');
    expect(page.element().querySelector('report-place-picker')).toBeNull();
    expect(scrollToPosition).toHaveBeenCalledExactlyOnceWith([0, 0]);
  });

  describe('When the report does not arrive', () => {
    it('Then the page says why, and tries again when asked', async () => {
      expect.assertions(3);
      const page = await openPage('/meteo');

      await page.lose();

      expect(textsOf(page, '.headline')).toEqual(['Qui è tutto vuoto, per ora.']);

      find(page.element(), '[data-automation=retry]').click();
      await page.settle();
      page.http.expectOne('/api/report').flush(rainyAnswer());
      await page.settle();

      expect(textsOf(page, '[data-automation=headline]')).toEqual(['Nuvole, percepiti 3°.']);
      expect(page.element().querySelector('report-load-problem')).toBeNull();
    });

    it('Then the one before stays, with a line that says so', async () => {
      expect.assertions(2);
      const page = await openPage('/meteo');
      await page.give(rainyAnswer());

      await page.lose();

      expect(textsOf(page, '[role=status]')).toEqual([
        'Non arrivo al server. Vedi l’ultima versione arrivata. Riprova',
      ]);
      expect(textsOf(page, '[data-automation=headline]')).toEqual(['Nuvole, percepiti 3°.']);
    });
  });
});
