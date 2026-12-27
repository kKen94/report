import { describe, expect, it } from 'vitest';
import { ChecklistComponent, DialComponent, IconComponent, SkyComponent } from '@components';
import { CONSTANTS } from '@constants';
import { moonAgeAt, moonShadeOf } from '@helpers';
import type { Condition, Sky } from '@models';
import { find, render } from '../support/render';
import { atHourOf } from '../support/sample-report';

/**
 * @param element - a drawing.
 * @param selector - some of its parts.
 * @param attribute - an attribute.
 * @returns the attribute of each.
 */
function attributesOf(element: HTMLElement, selector: string, attribute: string): (string | null)[] {
  return [...element.querySelectorAll(selector)].map(part => part.getAttribute(attribute));
}

describe('Given an icon', () => {
  it('Then it is the drawing of its name, of the size asked for', () => {
    expect.assertions(3);

    const element = render(IconComponent, { name: 'rain', size: 16 }).nativeElement as HTMLElement;

    expect(find(element, 'path').getAttribute('d')).toBe(CONSTANTS.ICONS.rain);
    expect(find(element, 'svg').getAttribute('width')).toBe('16');
    expect(find(element, 'svg').getAttribute('aria-hidden')).toBe('true');
  });
});

describe('Given the dial', () => {
  /**
   * @param minutes - the minutes since midnight.
   * @param slice - the slice, in hundredths.
   * @returns the dial.
   */
  const draw = (minutes: number, slice: number): HTMLElement =>
    render(DialComponent, { minutes, slice }).nativeElement as HTMLElement;

  it('Then its hands say the hour, in the afternoon too, and the slice starts from it', () => {
    expect.assertions(3);

    // Half past three in the afternoon.
    const element = draw(15 * 60 + 30, 25);

    expect(attributesOf(element, 'g path', 'transform')).toEqual(['rotate(105 112 116)', 'rotate(180 112 116)']);
    expect(attributesOf(element, '.animate-slice', 'transform')).toEqual(['rotate(15 112 116)']);
    expect(attributesOf(element, '.animate-slice', 'stroke-dasharray')).toEqual(['25 100']);
  });

  it.each([
    [99, 'fill-shape'],
    [100, 'fill-strong'],
  ])('Then under a slice of %i the dial is %s, so a whole one has no seam', (slice, colour) => {
    expect.assertions(1);

    expect(attributesOf(draw(600, slice), 'circle:first-of-type', 'class')[0]).toContain(colour);
  });
});

describe('Given the sheet of the deadlines', () => {
  it.each([
    [[], 0, 0],
    [[false, true], 2, 1],
    [[true, true, true, true, true], CONSTANTS.CHECKLIST_LINES.length, CONSTANTS.CHECKLIST_LINES.length],
  ])('Then with %j it has %i lines, %i of them ticked', (done, lines, ticks) => {
    expect.assertions(2);

    const element = render(ChecklistComponent, { done }).nativeElement as HTMLElement;

    expect(element.querySelectorAll('g')).toHaveLength(lines);
    expect(element.querySelectorAll('path')).toHaveLength(ticks);
  });
});

describe('Given the sky', () => {
  const noon: Sky = { condition: 'clear', light: 'day', way: 0.5, hue: 250, chroma: 1, night: false };

  /**
   * @param change - what is different from a clear noon.
   * @param inputs - the inputs that are.
   * @returns the sky, drawn.
   */
  const draw = (change: Partial<Sky>, inputs: Record<string, unknown> = {}): HTMLElement =>
    render(SkyComponent, { sky: { ...noon, ...change }, condition: 'clear', now: atHourOf(12), ...inputs })
      .nativeElement as HTMLElement;

  it.each<[Condition, string, string | null]>([
    ['clear', 'open', null],
    ['shower', 'open', null],
    ['rain', 'grey', 'rain'],
    ['snow', 'grey', 'snow'],
  ])('Then a sky of %s has clouds (%s) and what falls (%s)', (condition, cover, falls) => {
    expect.assertions(1);

    const { dataset } = draw({}, { condition });

    expect([dataset['condition'], dataset['cover'], dataset['falls'] ?? null]).toEqual([condition, cover, falls]);
  });

  it.each([
    [0, 14, 0, '78', '1'],
    [0.5, 50, 1, '78', '1'],
    [0.9, 78.8, 0.309, '24', '-1'],
  ])('Then at %f of its way the sun is there, and what goes with it on the free side', (way, x, lift, clouds, side) => {
    expect.assertions(4);

    const { style } = draw({ way });

    expect(Number(style.getPropertyValue('--sx'))).toBeCloseTo(x, 5);
    expect(Number(style.getPropertyValue('--lift'))).toBeCloseTo(lift, 2);
    expect(style.getPropertyValue('--bx')).toBe(clouds);
    expect(style.getPropertyValue('--side')).toBe(side);
  });

  it.each([
    ['a week after a new one', '2026-12-16T18:00:00Z', null],
    ['four days after a full one', '2026-12-28T18:00:00Z', 'scale(-1 1)'],
  ])('Then %s the moon has the phase it has, on the right side', (_case, moment, turned) => {
    expect.assertions(2);
    const now = Date.parse(moment);

    const element = draw({ light: 'night' }, { now });

    expect(attributesOf(element, '.moon .fill-shape', 'd')).toEqual([moonShadeOf(moonAgeAt(now)).path]);
    expect(attributesOf(element, '.moon .fill-shape', 'transform')).toEqual([turned]);
  });

  it.each([
    [false, undefined],
    [true, ''],
  ])('Then while the hour is dragged (%s) the sun keeps up with the finger', (peeking, mark) => {
    expect.assertions(1);

    expect(draw({}, { peeking }).dataset['peeking']).toBe(mark);
  });
});
