import type { ComponentFixture } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DayLineComponent } from '@components';
import { CONSTANTS } from '@constants';
import type { DayLine } from '@models';
import { dayLineOf } from '../../app/helpers/day-line.helper';
import { MONDAY, SUNRISE_HOUR, SUNSET_HOUR } from '../mocks/day.mock';
import { ROME } from '../mocks/place.mock';
import { find, render, textOf } from '../support/render';
import { appointment, atHourOf, sampleReport, sampleWeather } from '../support/sample-report';

describe('Given the line of the day', () => {
  const sunrise = atHourOf(SUNRISE_HOUR);
  const sunset = atHourOf(SUNSET_HOUR);
  const middle = (sunrise + sunset) / 2;

  /**
   * Draws the line of the sample day: it rains from 9 to 11, then there is a shower.
   *
   * @param now - the moment it is.
   * @returns the line.
   */
  const draw = (now: number): ComponentFixture<DayLineComponent> => {
    const weather = sampleWeather(['cloud', 9], ['rain', 2], ['shower', 1], ['cloud', 1]);
    const days = [{ day: MONDAY, appointments: [appointment('Pranzo', [12.25, 13])] }];
    const line: DayLine | undefined = dayLineOf(sampleReport({ weather, days }), now, ROME);
    return render(DayLineComponent, { line, now, reading: 'Adesso 6°, nuvole' });
  };
  const elementOf = (fixture: ComponentFixture<unknown>): HTMLElement => fixture.nativeElement as HTMLElement;
  const barOf = (fixture: ComponentFixture<unknown>): HTMLInputElement =>
    find(elementOf(fixture), '[data-automation=day-line]') as HTMLInputElement;

  /**
   * Moves the bar, as a finger does.
   *
   * @param fixture - the line.
   * @param moment - where to.
   */
  const drag = (fixture: ComponentFixture<unknown>, moment: number): void => {
    const bar = barOf(fixture);
    bar.valueAsNumber = moment;
    bar.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('Then its ends are the sunrise and the sunset, with what it is like now between them', () => {
    expect.assertions(1);

    expect(textOf(elementOf(draw(middle)))).toBe('Alba 7:50 Adesso 6°, nuvole Tramonto 16:40');
  });

  it.each([
    ['in the middle of the day', middle, middle, 50],
    ['before the sunrise', atHourOf(5), sunrise, 0],
    ['a little after the sunset', atHourOf(17), sunset, 100],
  ])('Then %s the bar is where the day is', (_case, now, value, share) => {
    expect.assertions(3);

    const fixture = draw(now);

    expect(barOf(fixture).valueAsNumber).toBe(value);
    expect(barOf(fixture).getAttribute('aria-valuetext')).toBe('Adesso 6°, nuvole');
    expect(Number(find(elementOf(fixture), '.hand').style.getPropertyValue('--at'))).toBeCloseTo(share, 5);
  });

  it('Then it has a dot for each appointment, and what falls where it falls', () => {
    expect.assertions(4);

    const element = elementOf(draw(middle));
    const wet = [...element.querySelectorAll('.wet')];

    expect(find(element, '.dot').style.left).toBe('50%');
    expect(wet.map(spell => spell.classList.contains('light'))).toEqual([false, true]);
    expect(wet.map(spell => spell.querySelector('path')?.getAttribute('d'))).toEqual([
      CONSTANTS.DAY_LINE.MARKS.rain?.path,
      CONSTANTS.DAY_LINE.MARKS.shower?.path,
    ]);
    // Each spell draws its own marks: two patterns with one name would both be the first.
    expect(wet.map(spell => spell.querySelector('rect')?.getAttribute('fill'))).toEqual(['url(#wet-0)', 'url(#wet-1)']);
  });

  it('Then dragging the bar shows another hour, and a moment after it is let go it is now again', () => {
    expect.assertions(4);
    const fixture = draw(middle);

    drag(fixture, atHourOf(9));

    expect(fixture.componentInstance.peek()).toBe(atHourOf(9));
    expect(find(elementOf(fixture), '.hand').classList.contains('dragged')).toBe(true);

    barOf(fixture).dispatchEvent(new Event('change'));
    vi.advanceTimersByTime(CONSTANTS.PEEK_MS - 1);

    expect(fixture.componentInstance.peek()).toBe(atHourOf(9));

    vi.advanceTimersByTime(1);

    expect(fixture.componentInstance.peek()).toBeUndefined();
  });

  it.each(['touchend', 'touchcancel', 'pointerup'])(
    'Then a bar dragged and brought back where it was, which only a %s tells, comes back to now too',
    ending => {
      expect.assertions(2);
      const fixture = draw(atHourOf(17));

      drag(fixture, atHourOf(9));
      drag(fixture, sunset);
      barOf(fixture).dispatchEvent(new Event(ending));

      expect(fixture.componentInstance.peek()).toBe(sunset);

      vi.advanceTimersByTime(CONSTANTS.PEEK_MS);

      expect(fixture.componentInstance.peek()).toBeUndefined();
    },
  );

  it('Then who takes the bar again meanwhile keeps it', () => {
    expect.assertions(1);
    const fixture = draw(middle);
    drag(fixture, atHourOf(9));
    barOf(fixture).dispatchEvent(new Event('change'));

    drag(fixture, atHourOf(15));
    vi.advanceTimersByTime(2 * CONSTANTS.PEEK_MS);

    expect(fixture.componentInstance.peek()).toBe(atHourOf(15));
  });

  it('Then a line that goes away leaves nothing waiting', () => {
    expect.assertions(1);
    const fixture = draw(middle);
    barOf(fixture).dispatchEvent(new Event('change'));

    fixture.destroy();

    // Angular refuses a change to what is no longer there.
    expect(() => vi.advanceTimersByTime(CONSTANTS.PEEK_MS)).not.toThrow();
  });

  it('Then tomorrow’s has no bar: it is not a day one is in', () => {
    expect.assertions(2);

    const element = elementOf(draw(atHourOf(20)));

    expect(element.querySelector('input')).toBeNull();
    expect(element.querySelector('.hand')).toBeNull();
  });
});
