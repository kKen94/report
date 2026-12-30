import type { ComponentFixture } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { DayListComponent } from '@components';
import { dayRowsOf } from '../../app/helpers/weather-days.helper';
import { MEASURES } from '../mocks/measures.mock';
import { ROME } from '../mocks/place.mock';
import { find, render, textOf } from '../support/render';
import { atHourOf, sampleReport, sampleWeather } from '../support/sample-report';
import { weatherOf, withHours } from '../support/sample-weather';

/**
 * Draws the days after the Monday of the samples: two have their hours, the others do not.
 *
 * @returns the list.
 */
function draw(): ComponentFixture<DayListComponent> {
  const weather = weatherOf(sampleReport({ weather: withHours(sampleWeather(), () => MEASURES) }));
  return render(DayListComponent, { days: dayRowsOf(weather, atHourOf(10), ROME) });
}

/**
 * Presses a day.
 *
 * @param fixture - the list.
 * @param day - the day.
 * @returns whether it is open now, as its button says.
 */
function press(fixture: ComponentFixture<DayListComponent>, day: string): string | null {
  const row = find(fixture.nativeElement as HTMLElement, `[data-automation="${day}"]`);
  row.click();
  fixture.detectChanges();
  return row.getAttribute('aria-expanded');
}

describe('Given a list of days', () => {
  it('Then each says its weather and its temperatures, along those of all of them', () => {
    expect.assertions(3);
    const element = draw().nativeElement as HTMLElement;
    const rows = [...element.querySelectorAll('button')];

    // Where there is room it says what falls and the wind too, before it is opened.
    expect(textOf(rows[0])).toBe('Domani nuvole nuvole, minima −1° massima 8° Niente pioggia Fino a 12 km/h');
    expect(textOf(rows.at(-1))).toBe('Domenica nuvole nuvole, minima 4° massima 13°');
    expect(find(element, '.bg-strong').style.left).toBe('0%');
  });

  it('Then a day opens on its hours, from the morning, and on what there is to know, and closes', () => {
    expect.assertions(5);
    const fixture = draw();
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('[data-automation=day]')).toBeNull();
    expect(press(fixture, '2026-12-29')).toBe('true');

    const day = find(element, '[data-automation=day]');

    expect(day.querySelector('ol')?.getAttribute('aria-label')).toBe('Domani, ora per ora');
    expect([...day.querySelectorAll('ul li')].map(fact => textOf(fact).replaceAll('\u00a0', ' '))).toEqual([
      'Niente pioggia resta asciutto',
      'Fino a 12 km/h da nord-ovest, raffiche a 25',
      'Da 3° a 3° come si sentono fuori',
      'Umidità 70% aria umida',
      'UV 1 raggi bassi',
      '8 ore e 50 di luce, dalle 7:50 alle 16:40',
    ]);

    press(fixture, '2026-12-29');

    expect(element.querySelector('[data-automation=day]')).toBeNull();
  });

  it('Then the ones open stay so while another opens', () => {
    expect.assertions(3);
    const fixture = draw();
    const element = fixture.nativeElement as HTMLElement;
    const openDays = (): (string | null)[] =>
      [...element.querySelectorAll('[aria-expanded=true]')].map(row => row.getAttribute('data-automation'));

    press(fixture, '2026-12-30');
    press(fixture, '2026-12-29');

    expect(openDays()).toEqual(['2026-12-29', '2026-12-30']);
    expect(press(fixture, '2026-12-30')).toBe('false');
    expect(openDays()).toEqual(['2026-12-29']);
  });

  it('Then one the forecast has no hours of does not open, and does not say that it could', () => {
    expect.assertions(3);
    const fixture = draw();
    const row = find(fixture.nativeElement as HTMLElement, '[data-automation="2027-01-03"]') as HTMLButtonElement;

    expect(row.disabled).toBe(true);
    expect(row.hasAttribute('aria-expanded')).toBe(false);
    // Its weather alone, without the arrow of the ones that open.
    expect(row.querySelectorAll('report-icon')).toHaveLength(1);
  });
});
