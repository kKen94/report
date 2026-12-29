import { type Mock, vi } from 'vitest';

/**
 * Lets a page bring a piece of itself into view, which jsdom's cannot: nothing there has a size.
 *
 * @returns what is called to do it, on the piece.
 */
export function enableScrolling(): Mock<Element['scrollIntoView']> {
  const scrollIntoView = vi.fn<Element['scrollIntoView']>();
  Object.assign(Element.prototype, { scrollIntoView });
  return scrollIntoView;
}
