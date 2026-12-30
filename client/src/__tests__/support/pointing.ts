import { vi } from 'vitest';
import { SUNRISE_HOUR, SUNSET_HOUR } from '../mocks/day.mock';

/**
 * Presses, moves or lifts a pointer. The specs' browser lets only the mouse be held, whose number is 1.
 *
 * @param target - what is under it.
 * @param type - what it does: `pointerdown`, `pointermove`, `pointerup`, `pointercancel`.
 * @param clientX - how far from the left of the window it is, in pixels.
 * @param change - what is not the usual.
 */
export function point(target: Element, type: string, clientX: number, change: PointerEventInit = {}): void {
  target.dispatchEvent(new PointerEvent(type, { bubbles: true, isPrimary: true, pointerId: 1, clientX, ...change }));
}

/**
 * Drags the line of a sample day from its sunrise to an hour, and keeps the finger there. A pixel of it is a minute.
 *
 * @param strip - the part of the line a finger can take.
 * @param hour - the hour.
 */
export function dragLineTo(strip: Element, hour: number): void {
  const pixelOf = (at: number): number => Math.round((at - SUNRISE_HOUR) * 60);
  vi.spyOn(strip, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, pixelOf(SUNSET_HOUR), 16));
  point(strip, 'pointerdown', 0);
  point(strip, 'pointermove', pixelOf(hour));
}
