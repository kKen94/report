import { describe, expect, it } from 'vitest';
import {
  ChecklistComponent,
  ColumnsComponent,
  DialComponent,
  FacadeComponent,
  HorizonComponent,
  IconComponent,
  PaperComponent,
  RingsComponent,
  SkyComponent,
} from '@components';
import { CONSTANTS, ICONS } from '@constants';
import { moonAgeAt, moonShadeOf } from '@helpers';
import type { Condition, Sky, WindowLight } from '@models';
import { CLEAR_NOON } from '../mocks/sky.mock';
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

    expect(find(element, 'path').getAttribute('d')).toBe(ICONS.rain);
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

describe('Given the newspaper of the news', () => {
  it.each([
    ['nothing in it yet', [], 5, 0, '9'],
    ['two stories, one read', [true, false], 2, 1, '9'],
    ['as many as the big lines are', [true, true, true, true, true], 5, 5, '9'],
    ['one more', [true, true, true, true, true, false], 6, 5, '6'],
    ['as many as the lines of two columns', Array.from({ length: 12 }, () => false), 12, 0, '6'],
    ['one more than those', Array.from({ length: 13 }, () => true), 13, 13, '4.5'],
    ['the most there can be', Array.from({ length: 20 }, () => false), 20, 0, '4.5'],
    ['more than those', Array.from({ length: 21 }, () => true), 20, 20, '4.5'],
  ])('Then with %s it has a line for each one, dark once it is read', (_case, read, lines, dark, thickness) => {
    expect.assertions(2);

    const element = render(PaperComponent, { read }).nativeElement as HTMLElement;

    expect(element.querySelectorAll(`rect[height="${thickness}"]`)).toHaveLength(lines);
    expect(element.querySelectorAll('.fill-ink')).toHaveLength(dark);
  });

  it('Then no line of a page lies on another, nor on the picture, nor out of the sheet', () => {
    expect.assertions(3);

    for (const { top, picture, thickness, lines } of CONSTANTS.PAPERS) {
      const boxes = [
        { x: 14, y: top, width: 48, height: picture },
        ...lines.map(line => ({ ...line, height: thickness })),
      ];
      const wrong = boxes.filter(
        (one, index) =>
          one.x < 14 ||
          one.x + one.width > 148 ||
          one.y + one.height > 148 ||
          boxes
            .slice(index + 1)
            .some(
              two =>
                one.x < two.x + two.width &&
                two.x < one.x + one.width &&
                one.y < two.y + two.height &&
                two.y < one.y + one.height,
            ),
      );

      expect(wrong).toEqual([]);
    }
  });

  it.each([
    [false, '0 0 162 156'],
    [true, '14 60 134 96'],
  ])('Then seen from close (%s) it has no empty space over it', (close, view) => {
    expect.assertions(1);

    const element = render(PaperComponent, { read: [], close }).nativeElement as HTMLElement;

    expect(find(element, 'svg').getAttribute('viewBox')).toBe(view);
  });
});

describe('Given the horizon of a trip', () => {
  /**
   * @param way - how far the sun is on its way; nothing by night.
   * @param now - the moment it is.
   * @returns the horizon, drawn.
   */
  const draw = (way: number | undefined, now = atHourOf(12)): HTMLElement =>
    render(HorizonComponent, { way, now }).nativeElement as HTMLElement;

  it.each([
    [0, 84, 118],
    [0.5, 165, 90],
    [1, 246, 118],
  ])('Then at %f of its way the sun is at %i, %i, and there is no moon', (way, x, y) => {
    expect.assertions(2);

    const element = draw(way);
    const [sun] = [...element.querySelectorAll('.fill-sun')].map(part => [
      Number(part.getAttribute('cx')),
      Number(part.getAttribute('cy')),
    ]);

    expect(sun?.map(Math.round)).toEqual([x, y]);
    expect(element.querySelector('.fill-lit')).toBeNull();
  });

  it.each([
    ['2026-12-16T18:00:00Z', null],
    ['2026-12-28T18:00:00Z', 'scale(-1 1)'],
  ])('Then by night there are the stars and the moon of %s', (moment, turned) => {
    expect.assertions(3);
    const now = Date.parse(moment);

    const element = draw(undefined, now);

    expect(element.querySelector('.fill-sun')).toBeNull();
    expect(element.querySelectorAll('.fill-lit')).toHaveLength(1 + CONSTANTS.HORIZON_STARS.length);
    expect(
      attributesOf(element, 'g .fill-shape', 'd').concat(attributesOf(element, 'g .fill-shape', 'transform')),
    ).toEqual([moonShadeOf(moonAgeAt(now)).path, turned]);
  });
});

describe('Given the front of the house', () => {
  /**
   * @param windows - its windows.
   * @returns where each is, and how wide, in tenths.
   */
  const panesOf = (windows: readonly WindowLight[]): number[][] => {
    const element = render(FacadeComponent, { windows }).nativeElement as HTMLElement;
    return [...element.querySelectorAll('rect')]
      .slice(1)
      .map(pane => ['x', 'y', 'width'].map(name => Math.round(Number(pane.getAttribute(name)) * 10) / 10));
  };

  it('Then a window is lit, dark, or of the colour of the wall behind when nobody knows', () => {
    expect.assertions(1);

    const element = render(FacadeComponent, { windows: ['lit', 'unlit', 'unknown'] }).nativeElement as HTMLElement;

    expect(attributesOf(element, 'rect', 'class').map(name => name?.split(' ').at(-1))).toEqual([
      'fill-shape',
      'fill-lit',
      'fill-unlit',
      'fill-ground',
    ]);
  });

  it.each([
    [true, 1],
    [false, 0],
  ])('Then there is a box next to it when there is one: %s', (box, boxes) => {
    expect.assertions(1);

    const element = render(FacadeComponent, { windows: ['lit'], box }).nativeElement as HTMLElement;

    expect(element.querySelectorAll('g rect')).toHaveLength(boxes);
  });

  it.each([
    ['one', 1, [[100, 111, 24]]],
    [
      'two, side by side',
      2,
      [
        [89.4, 114.4, 17.2],
        [117.4, 114.4, 17.2],
      ],
    ],
    [
      'three, the last one in the middle',
      3,
      [
        [90, 102, 16],
        [118, 102, 16],
        [104, 128, 16],
      ],
    ],
    [
      'four',
      4,
      [
        [90, 102, 16],
        [118, 102, 16],
        [90, 128, 16],
        [118, 128, 16],
      ],
    ],
  ])('Then %s of them are in their place', (_case, count, expected) => {
    expect.assertions(1);

    expect(panesOf(Array.from({ length: count }, () => 'lit' as const))).toEqual(expected);
  });

  it.each([5, 7, 11, 16, 41])('Then %i of them stay on the wall, one beside the other', count => {
    expect.assertions(3);

    const panes = panesOf(Array.from({ length: count }, () => 'lit' as const));
    const isOver = ([x = 0, y = 0, side = 0]: number[], [left = 0, top = 0]: number[]): boolean =>
      Math.abs(x - left) < side && Math.abs(y - top) < side;

    expect(panes).toHaveLength(count);
    // The wall goes from 78 to 146, and under the roof from 92 to the edge of the drawing, 156.
    expect(panes.every(([x = 0, y = 0, side = 0]) => x > 80 && x + side < 144 && y > 94 && y + side < 154)).toBe(true);
    expect(panes.some((pane, index) => panes.slice(index + 1).some(other => isOver(pane, other)))).toBe(false);
  });
});

describe('Given the sky', () => {
  /**
   * @param change - what is different from a clear noon.
   * @param inputs - the inputs that are.
   * @returns the sky, drawn.
   */
  const draw = (change: Partial<Sky>, inputs: Record<string, unknown> = {}): HTMLElement =>
    render(SkyComponent, { sky: { ...CLEAR_NOON, ...change }, condition: 'clear', now: atHourOf(12), ...inputs })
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

describe('Given the drawing of the money', () => {
  it('Then the last column is the one that stands out, and the coin is on the one before', () => {
    expect.assertions(4);

    const element = render(ColumnsComponent, {}).nativeElement as HTMLElement;

    expect(attributesOf(element, 'rect', 'x')).toEqual(['14', '42', '70', '98', '126']);
    expect(attributesOf(element, 'rect.fill-strong', 'x')).toEqual(['126']);
    // The coin is over the middle of its column, which is 21 wide and 80 high.
    expect(attributesOf(element, 'g', 'transform')).toEqual(['translate(108.5 66)']);
    // Every column stands on the bottom of the drawing.
    expect(
      [...element.querySelectorAll('rect')].map(
        column => Number(column.getAttribute('y')) + Number(column.getAttribute('height')),
      ),
    ).toEqual(CONSTANTS.COLUMNS.HEIGHTS.map(() => 162));
  });
});

describe('Given the drawing of the health', () => {
  it('Then its circles are one in the other', () => {
    expect.assertions(1);

    const element = render(RingsComponent, {}).nativeElement as HTMLElement;

    expect(attributesOf(element, 'circle', 'r')).toEqual(['54', '35', '15']);
  });
});
