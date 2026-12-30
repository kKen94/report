import { afterEach, describe, expect, it, vi } from 'vitest';
import { HourListComponent } from '@components';
import { ICONS } from '@constants';
import type { HourRow, WeatherAnswer } from '@models';
import { hourRowsOf } from '../../app/helpers/weather-hours.helper';
import { ROME } from '../mocks/place.mock';
import { find, render, textOf } from '../support/render';
import { atHourOf, sampleReport, windyWeather } from '../support/sample-report';
import { measuredDay, weatherOf } from '../support/sample-weather';

/**
 * Makes the rows of the hours of the Monday of the samples, which has a strong wind from 13 to 14.
 *
 * @param change - what an hour has that is different, by its number.
 * @returns the rows.
 */
function rowsWith(change: (hour: number) => Partial<WeatherAnswer['hours'][number]> = () => ({})): HourRow[] {
  const weather = weatherOf(sampleReport({ weather: windyWeather(13, 14) }));
  return hourRowsOf(weather, measuredDay(change), atHourOf(12), ROME);
}

/**
 * Draws a list of hours.
 *
 * @param hours - the hours.
 * @param start - the one it opens on.
 * @returns the list.
 */
function draw(hours: readonly HourRow[], start?: number): HTMLElement {
  return find(render(HourListComponent, { hours, label: 'Ora per ora', start }).nativeElement as HTMLElement, 'ol');
}

describe('Given a list of hours', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('Then each says its weather, how likely it is that something falls, and the wind', () => {
    expect.assertions(2);

    const list = draw(rowsWith(hour => (hour === 13 ? { condition: 'rain', chance: 85, rain: 1.2, gusts: 72 } : {})));

    expect([...list.children].slice(12, 14).map(textOf)).toEqual([
      'Ora nuvole 6° vento da nord-ovest a 12',
      '13 pioggia 6° probabilità 85% vento da nord-ovest a 12 raffiche a 72',
    ]);
    // The keyboard gets to it, to move it: not every browser does it by itself.
    expect([list.tabIndex, list.getAttribute('aria-label')]).toEqual([0, 'Ora per ora']);
  });

  it('Then the arrow of the wind goes where the wind does, and is not there when nobody knows where', () => {
    expect.assertions(2);
    const list = draw(rowsWith(hour => (hour === 0 ? { windFrom: undefined } : {})));
    const arrowsOf = (hour: number): string[] =>
      [...(list.children[hour]?.querySelectorAll<HTMLElement>('report-icon') ?? [])]
        .filter(icon => icon.querySelector('path')?.getAttribute('d') === ICONS.arrow)
        .map(icon => icon.style.rotate);

    expect(arrowsOf(0)).toEqual([]);
    expect(arrowsOf(1)).toEqual(['135deg']);
  });

  it('Then what falls has a bar as tall as there is of it', () => {
    expect.assertions(1);

    const list = draw(rowsWith(hour => (hour < 2 ? { chance: 80, rain: hour + 1 } : {})));

    expect([...list.querySelectorAll<HTMLElement>('.bg-strong')].map(({ style }) => style.height)).toEqual([
      '25%',
      '50%',
    ]);
  });

  it.each([
    ['may fall, and nobody knows how much', { chance: 60, rain: undefined }],
    ['falls, and nobody knows how likely it was', { chance: undefined, rain: 0.4 }],
  ])('Then there is room for the bars when in an hour something %s', (_case, change) => {
    expect.assertions(1);

    expect(draw(rowsWith(hour => (hour === 15 ? change : {}))).querySelector('.bg-ground')).not.toBeNull();
  });

  it('Then when nothing falls there is no room for the bars', () => {
    expect.assertions(1);

    expect(draw(rowsWith()).querySelector('.bg-ground')).toBeNull();
  });

  it('Then an hour whose temperature nobody knows has no piece of the line', () => {
    expect.assertions(2);

    const list = draw(
      rowsWith().map((row, hour) => (hour === 3 ? { ...row, temperature: '–', curve: undefined } : row)),
    );

    expect(list.children[3]?.querySelector('.stroke-strong')).toBeNull();
    expect(list.children[4]?.querySelectorAll('path.stroke-strong')).toHaveLength(1);
  });

  it.each([
    ['on the hour asked for', 7, 7 * 54],
    ['on the first one, when it is asked for none', undefined, 0],
    ['on the first one, when it does not have the one asked for', 40, 0],
  ])('Then it opens %s', (_case, start, left) => {
    expect.assertions(1);
    // Nothing has a size in the browser of the specs.
    vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (this: HTMLElement) {
      return [...(this.parentElement?.children ?? [])].indexOf(this) * 54;
    });

    expect(draw(rowsWith(), start === undefined ? undefined : atHourOf(start)).scrollLeft).toBe(left);
  });
});
