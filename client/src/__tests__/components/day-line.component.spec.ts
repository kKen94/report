import type { ComponentFixture } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DayLineComponent } from '@components';
import { CONSTANTS } from '@constants';
import type { DayLine } from '@models';
import { dayLineOf } from '../../app/helpers/day-line.helper';
import { MONDAY, SUNRISE_HOUR, SUNSET_HOUR } from '../mocks/day.mock';
import { ROME } from '../mocks/place.mock';
import { point } from '../support/pointing';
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
  const barOf = (fixture: ComponentFixture<unknown>): HTMLElement => find(elementOf(fixture), '.hand');
  const sliderOf = (fixture: ComponentFixture<unknown>): HTMLInputElement =>
    find(elementOf(fixture), 'input') as HTMLInputElement;

  /**
   * Moves the slider under the bar, as the keyboard does.
   *
   * @param fixture - the line.
   * @param moment - where to.
   */
  const step = (fixture: ComponentFixture<unknown>, moment: number): void => {
    const slider = sliderOf(fixture);
    slider.valueAsNumber = moment;
    slider.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  };

  /**
   * Draws the line where a finger can take it: 200 pixels of it, the first one 100 from the left of the window.
   *
   * @param now - the moment it is.
   * @returns the line, and where a finger goes.
   */
  const reach = (now: number): { fixture: ComponentFixture<DayLineComponent>; strip: HTMLElement } => {
    const fixture = draw(now);
    const strip = find(elementOf(fixture), '[data-automation=day-line]');
    vi.spyOn(strip, 'getBoundingClientRect').mockReturnValue(new DOMRect(100, 0, 200, 16));
    return { fixture, strip };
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

    expect(sliderOf(fixture).valueAsNumber).toBe(value);
    expect(sliderOf(fixture).getAttribute('aria-valuetext')).toBe('Adesso 6°, nuvole');
    expect(Number(barOf(fixture).style.getPropertyValue('--at'))).toBeCloseTo(share, 5);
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

  describe('When a finger, or the mouse, takes it', () => {
    it('Then the bar comes under it from anywhere, and a moment after it is let go it is now again', () => {
      expect.assertions(6);
      const { fixture, strip } = reach(sunrise);
      const hold = vi.spyOn(strip, 'setPointerCapture');

      point(strip, 'pointerdown', 250);

      // Until it moves it may be about to move the page. The line holds it, though: off the line it goes on moving it.
      expect(fixture.componentInstance.peek()).toBeUndefined();
      expect(hold).toHaveBeenCalledExactlyOnceWith(1);

      point(strip, 'pointermove', 200);
      fixture.detectChanges();

      expect(fixture.componentInstance.peek()).toBe(middle);
      expect(barOf(fixture).classList.contains('dragged')).toBe(true);

      point(strip, 'pointerup', 200);
      vi.advanceTimersByTime(CONSTANTS.PEEK_MS - 1);

      expect(fixture.componentInstance.peek()).toBe(middle);

      vi.advanceTimersByTime(1);

      expect(fixture.componentInstance.peek()).toBeUndefined();
    });

    it('Then beyond the ends of the line the bar stops at them', () => {
      expect.assertions(2);
      const { fixture, strip } = reach(middle);
      point(strip, 'pointerdown', 200);

      point(strip, 'pointermove', 20);

      expect(fixture.componentInstance.peek()).toBe(sunrise);

      point(strip, 'pointermove', 390);

      expect(fixture.componentInstance.peek()).toBe(sunset);
    });

    it('Then a press that does not move shows the hour it is on', () => {
      expect.assertions(2);
      const { fixture, strip } = reach(sunrise);
      point(strip, 'pointerdown', 200);

      point(strip, 'pointerup', 200);

      expect(fixture.componentInstance.peek()).toBe(middle);

      vi.advanceTimersByTime(CONSTANTS.PEEK_MS);

      expect(fixture.componentInstance.peek()).toBeUndefined();
    });

    it('Then one that goes up or down is for the page, until it goes along the line', () => {
      expect.assertions(3);
      const { fixture, strip } = reach(sunrise);
      point(strip, 'pointerdown', 200, { clientY: 40 });

      // Some browsers say that it has moved before it has.
      point(strip, 'pointermove', 200, { clientY: 40 });
      point(strip, 'pointermove', 205, { clientY: 62 });

      expect(fixture.componentInstance.peek()).toBeUndefined();

      point(strip, 'pointermove', 250, { clientY: 62 });

      expect(fixture.componentInstance.peek()).toBe((middle + sunset) / 2);

      // From then on it is the bar's, wherever it goes.
      point(strip, 'pointermove', 200, { clientY: 122 });

      expect(fixture.componentInstance.peek()).toBe(middle);
    });

    it('Then one the page has taken away leaves the hour it is', () => {
      expect.assertions(2);
      const { fixture, strip } = reach(sunrise);
      point(strip, 'pointerdown', 200);

      point(strip, 'pointercancel', 0);
      point(strip, 'pointermove', 250);
      point(strip, 'pointerup', 250);

      expect(fixture.componentInstance.peek()).toBeUndefined();

      vi.advanceTimersByTime(CONSTANTS.PEEK_MS);

      expect(fixture.componentInstance.peek()).toBeUndefined();
    });

    it.each([
      ['another button of the mouse', { button: 2 }],
      ['a second finger', { isPrimary: false }],
    ])('Then %s does not take it', (_case, change) => {
      expect.assertions(1);
      const { fixture, strip } = reach(sunrise);
      point(strip, 'pointerdown', 200, change);

      point(strip, 'pointermove', 250, change);

      expect(fixture.componentInstance.peek()).toBeUndefined();
    });

    it('Then another finger does not move the bar one holds', () => {
      expect.assertions(1);
      const { fixture, strip } = reach(sunrise);
      point(strip, 'pointerdown', 200);
      point(strip, 'pointermove', 250);

      point(strip, 'pointermove', 110, { pointerId: 2 });
      point(strip, 'pointerup', 110, { pointerId: 2 });

      expect(fixture.componentInstance.peek()).toBe((middle + sunset) / 2);
    });
  });

  describe('When the keyboard moves it', () => {
    it('Then it shows another hour, and a moment after it is now again', () => {
      expect.assertions(4);
      const fixture = draw(middle);

      step(fixture, atHourOf(9));

      expect(fixture.componentInstance.peek()).toBe(atHourOf(9));
      expect(barOf(fixture).classList.contains('dragged')).toBe(true);

      sliderOf(fixture).dispatchEvent(new Event('change'));
      vi.advanceTimersByTime(CONSTANTS.PEEK_MS - 1);

      expect(fixture.componentInstance.peek()).toBe(atHourOf(9));

      vi.advanceTimersByTime(1);

      expect(fixture.componentInstance.peek()).toBeUndefined();
    });

    it('Then who takes the bar again meanwhile keeps it', () => {
      expect.assertions(1);
      const fixture = draw(middle);
      step(fixture, atHourOf(9));
      sliderOf(fixture).dispatchEvent(new Event('change'));

      step(fixture, atHourOf(15));
      vi.advanceTimersByTime(2 * CONSTANTS.PEEK_MS);

      expect(fixture.componentInstance.peek()).toBe(atHourOf(15));
    });
  });

  it('Then a line that goes away leaves nothing waiting to move it, however many times it was let go', () => {
    expect.assertions(1);
    const fixture = draw(middle);
    step(fixture, atHourOf(9));
    sliderOf(fixture).dispatchEvent(new Event('change'));
    sliderOf(fixture).dispatchEvent(new Event('change'));

    fixture.destroy();
    vi.advanceTimersByTime(CONSTANTS.PEEK_MS);

    expect(fixture.componentInstance.peek()).toBe(atHourOf(9));
  });

  it('Then tomorrow’s has its bar too, which waits at the sunrise and moves as the one of today', () => {
    expect.assertions(4);
    const { fixture, strip } = reach(atHourOf(20));

    expect(barOf(fixture).style.getPropertyValue('--at')).toBe('0');
    expect(sliderOf(fixture).getAttribute('aria-label')).toBe('Scorri la giornata di domani');

    point(strip, 'pointerdown', 110);
    point(strip, 'pointermove', 200);
    fixture.detectChanges();

    expect(fixture.componentInstance.peek()).toBe(middle + CONSTANTS.DAY_MS);
    expect(barOf(fixture).style.getPropertyValue('--at')).toBe('50');
  });
});
